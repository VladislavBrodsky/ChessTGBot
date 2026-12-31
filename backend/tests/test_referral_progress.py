from datetime import datetime, timedelta, timezone
import pytest
from app.models.user import User
from app.models.gamification import Referral
from app.models.game_history import GameHistory
from app.models.transaction import Transaction
from app.api.v1.endpoints.users import get_referral_stats
from app.services.gamification_service import GamificationService

@pytest.mark.asyncio
async def test_qualification_is_not_credit_and_stats_are_read_only(db_session):
    inviter = User(telegram_id=827701, first_name='Inviter', balance=0, level=1)
    recruit = User(telegram_id=827702, first_name='Friend', balance=0, level=1)
    db_session.add_all([inviter, recruit]); await db_session.flush()
    joined = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(hours=1)
    db_session.add(Referral(referrer_id=inviter.id, referred_user_id=recruit.id, created_at=joined))
    games=[]
    for i in range(3):
        g=GameHistory(game_id=f'progress-{i}', white_player_id=recruit.telegram_id, black_player_id=827703,
                      game_type='computer', bid_amount=0, result_type='checkmate', total_moves=30)
        games.append(g); db_session.add(g)
    await db_session.commit()
    stats=await get_referral_stats(db_session,inviter)
    assert stats.milestone_progress.pending_activity == 1
    assert stats.milestone_progress.qualified == 0
    assert stats.reward_terms.referrer_bonus_cents == 10
    for game in games:
        game.game_type='online'; game.bid_amount=100
    await db_session.commit()
    stats=await get_referral_stats(db_session,inviter)
    assert stats.milestone_progress.qualified == 1
    assert stats.milestone_progress.usdt_credited == 0
    assert stats.milestone_progress.gram_credited == 0
    assert inviter.balance == 0
    db_session.add(Transaction(user_id=recruit.telegram_id,type='deposit',amount=100,status='completed',reference_id='progress-deposit'))
    await db_session.commit()
    await GamificationService.check_referral_game_milestone(db_session,recruit.id); await db_session.commit()
    await GamificationService.check_referral_game_milestone(db_session,recruit.id); await db_session.commit()
    stats=await get_referral_stats(db_session,inviter)
    assert stats.milestone_progress.usdt_credited == 1
    assert stats.milestone_progress.gram_credited == 1
    assert inviter.balance == 10
    assert stats.reward_terms.daily_bonuses_used == 1
    assert stats.reward_terms.referrer_xp_bonus == 50
    assert stats.reward_terms.recruit_bonus_cents == 5
    assert stats.milestones[0].target == 1
    assert stats.milestones[0].reached is True
    assert stats.milestones[0].credited is True
    assert stats.milestones[1].reached is False
    assert stats.commission_tier.name == 'Recruit'
    assert stats.commission_tier.active_depth == 1
    assert stats.commission_tier.next_tier_name == 'Pawn'
    assert stats.commission_tier.next_tier_level == 11
    assert len(stats.recent_referrals) == 1
    assert stats.recent_referrals[0].qualifying_games == 3
    assert stats.recent_referrals[0].has_deposited is True
    assert stats.recent_referrals[0].usdt_credited is True
    assert stats.recent_referrals[0].gram_credited is True


@pytest.mark.asyncio
async def test_recent_referrals_prioritize_progressing_friends_and_tiers(db_session):
    inviter = User(telegram_id=827750, first_name='Commander', balance=0, level=25, is_premium=True)
    idle_friend = User(telegram_id=827751, first_name='Idle', balance=0, level=1)
    active_friend = User(telegram_id=827752, first_name='AlmostThere', balance=0, level=1)
    db_session.add_all([inviter, idle_friend, active_friend])
    await db_session.flush()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    db_session.add(Referral(referrer_id=inviter.id, referred_user_id=active_friend.id, created_at=now - timedelta(hours=3)))
    db_session.add(Referral(referrer_id=inviter.id, referred_user_id=idle_friend.id, created_at=now - timedelta(minutes=5)))
    for i in range(2):
        db_session.add(GameHistory(
            game_id=f'in-progress-{i}',
            white_player_id=active_friend.telegram_id,
            black_player_id=827799,
            game_type='online',
            bid_amount=100,
            result_type='checkmate',
            total_moves=24,
            ended_at=now - timedelta(minutes=10),
        ))
    db_session.add(Transaction(
        user_id=active_friend.telegram_id,
        type='deposit',
        amount=500,
        status='completed',
        reference_id='dep-in-progress',
        created_at=now - timedelta(hours=1),
    ))
    await db_session.commit()

    stats = await get_referral_stats(db_session, inviter)
    assert stats.reward_terms.referrer_bonus_cents == 20
    assert stats.reward_terms.referrer_xp_bonus == 100
    assert stats.reward_terms.daily_bonuses_used == 0
    assert stats.commission_tier.name == 'Knight'
    assert stats.commission_tier.active_depth == 3
    assert stats.commission_tier.next_tier_name == 'Master'
    assert stats.commission_tier.next_tier_level == 31
    assert len(stats.recent_referrals) == 2
    # Friend with 2/3 matches + deposit surfaces ahead of the newer 0/3 friend
    assert stats.recent_referrals[0].display_name == 'AlmostThere'
    assert stats.recent_referrals[0].qualifying_games == 2
    assert stats.recent_referrals[0].has_deposited is True
    assert stats.recent_referrals[0].qualified is False
    assert stats.recent_referrals[1].display_name == 'Idle'
    assert stats.recent_referrals[1].qualifying_games == 0
    assert stats.recent_referrals[1].has_deposited is False


@pytest.mark.asyncio
async def test_legacy_activated_referrals_count_as_qualified_without_paid_game_rows(db_session):
    inviter = User(telegram_id=827780, first_name='EliteVeteran', balance=280, level=61)
    legacy_friend = User(telegram_id=827781, first_name='LegacyActivated', balance=0, level=4)
    pending_friend = User(telegram_id=827782, first_name='PendingNew', balance=0, level=1)
    db_session.add_all([inviter, legacy_friend, pending_friend])
    await db_session.flush()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    db_session.add(Referral(
        referrer_id=inviter.id,
        referred_user_id=legacy_friend.id,
        created_at=now - timedelta(days=40),
        activated_at=now - timedelta(days=39),
    ))
    db_session.add(Referral(
        referrer_id=inviter.id,
        referred_user_id=pending_friend.id,
        created_at=now - timedelta(hours=2),
        activated_at=None,
    ))
    db_session.add(Transaction(
        user_id=inviter.telegram_id,
        type='referral_commission',
        amount=20,
        status='completed',
        reference_id=f'ref_signup_bonus_{legacy_friend.telegram_id}',
        created_at=now - timedelta(days=39),
    ))
    await db_session.commit()

    stats = await get_referral_stats(db_session, inviter)
    assert stats.activated_referrals == 1
    assert stats.milestone_progress.joined == 2
    assert stats.milestone_progress.qualified == 1
    assert stats.milestone_progress.pending_activity == 1
    assert stats.milestone_progress.usdt_credited == 1
    legacy_item = next(item for item in stats.recent_referrals if item.display_name == 'LegacyActivated')
    assert legacy_item.qualified is True
    assert legacy_item.qualifying_games == 3
    assert legacy_item.usdt_credited is True
