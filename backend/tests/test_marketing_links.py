"""Content links record first-touch source and keep approved website destinations."""
from datetime import timedelta
import hashlib
import hmac
import json
import time
from types import SimpleNamespace
from unittest.mock import AsyncMock
from urllib.parse import quote

import pytest
from fastapi import HTTPException
from sqlalchemy import func, select

from app.core.config import get_settings
from app.models.friend_invite import PlayerLaunchIntent
from app.models.gamification import Referral
from app.models.player_tracking import PlayerAcquisition
from app.models.user import User
from app.services import friend_invites as invites
from app.services import player_tracking

pytestmark = pytest.mark.asyncio
LINK = 'mk_tg_2026_10_14_tg_community'


def signed_init_data(uid, start_param):
    user = json.dumps({'id': uid, 'first_name': 'Reader'})
    auth_date = str(int(time.time()))
    check = '\n'.join([f'auth_date={auth_date}', f'start_param={start_param}', f'user={user}'])
    secret = hmac.new(b'WebAppData', get_settings().TELEGRAM_BOT_TOKEN.encode(), hashlib.sha256).digest()
    digest = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    return f'auth_date={auth_date}&start_param={start_param}&user={quote(user)}&hash={digest}'


async def test_marketing_campaign_accepts_only_wellformed_content_codes():
    assert player_tracking.marketing_campaign(LINK) == LINK
    assert player_tracking.marketing_campaign('mk_TG_Post-1') == 'mk_tg_post-1'
    assert player_tracking.marketing_campaign('mk_' + 'a' * 61) == 'mk_' + 'a' * 61
    for parameter in ('', None, 'mk_', 'mk_a.b', 'mk_' + 'a' * 62, 'ref_friend', 'go_' + 'a' * 20):
        assert player_tracking.marketing_campaign(parameter) is None


async def test_signed_signup_records_content_source_and_not_a_referral(client, db_session):
    response = await client.post('/api/v1/users/sync', headers={'X-Telegram-Init-Data': signed_init_data(540001, LINK)})
    assert response.status_code == 200
    acquired = await db_session.get(PlayerAcquisition, 540001)
    assert acquired.campaign == LINK and acquired.inviter_id is None
    assert (await db_session.execute(select(func.count()).select_from(Referral))).scalar_one() == 0
    # Content links never become a recoverable invitation in the inbox.
    assert await db_session.get(PlayerLaunchIntent, 540001) is None


async def test_preview_routes_home_and_keeps_the_first_source(db_session):
    now = player_tracking.utcnow()
    new = User(telegram_id=540011, first_name='New', created_at=now)
    old = User(telegram_id=540012, first_name='Existing', created_at=now - timedelta(days=30))
    db_session.add_all([new, old]); await db_session.commit()

    assert await invites.preview(db_session, new, LINK) == {'kind': 'route', 'destination': 'home'}
    assert await invites.preview(db_session, new, 'mk_x_2026_10_15_x_1') == {'kind': 'route', 'destination': 'home'}
    assert await invites.preview(db_session, old, LINK) == {'kind': 'route', 'destination': 'home'}
    await db_session.commit()

    assert (await db_session.get(PlayerAcquisition, 540011)).campaign == LINK
    assert await db_session.get(PlayerAcquisition, 540012) is None
    with pytest.raises(HTTPException) as error:
        await invites.preview(db_session, new, 'mk_')
    assert error.value.status_code == 404


async def test_website_campaigns_preserve_play_and_academy_destinations(db_session):
    new = User(telegram_id=540013, first_name='New', created_at=player_tracking.utcnow())
    db_session.add(new); await db_session.commit()

    assert await invites.preview(db_session, new, 'mk_web_play_arena') == {'kind': 'route', 'destination': 'arena'}
    assert await invites.preview(db_session, new, 'mk_web_academy') == {'kind': 'route', 'destination': 'academy'}
    assert await invites.preview(db_session, new, 'mk_tg_academy_2026_12_24_tg_1') == {'kind': 'route', 'destination': 'academy'}
    assert await invites.preview(db_session, new, 'mk_tg_play_2026_12_24_tg_2') == {'kind': 'route', 'destination': 'arena'}
    assert await invites.preview(db_session, new, 'mk_tg_practice_2026_12_24_tg_2') == {'kind': 'route', 'destination': 'practice'}
    assert await invites.preview(db_session, new, 'mk_yt_play_bio') == {'kind': 'route', 'destination': 'arena'}
    assert await invites.preview(db_session, new, 'mk_yt_academy_bio') == {'kind': 'route', 'destination': 'academy'}
    assert await invites.preview(db_session, new, 'mk_yt_play_web') == {'kind': 'route', 'destination': 'arena'}
    assert await invites.preview(db_session, new, 'mk_yt_academy_web') == {'kind': 'route', 'destination': 'academy'}
    assert await invites.preview(db_session, new, 'mk_yt_home_web') == {'kind': 'route', 'destination': 'home'}
    assert await invites.preview(db_session, new, 'mk_ig_play_bio') == {'kind': 'route', 'destination': 'arena'}
    assert await invites.preview(db_session, new, 'mk_web_rules') == {'kind': 'route', 'destination': 'home'}
    await db_session.commit()

    # Attribution is first touch. Opening more website links cannot overwrite it.
    assert (await db_session.get(PlayerAcquisition, 540013)).campaign == 'mk_web_play_arena'


async def test_academy_share_links_route_to_academy_and_reject_malformed(db_session):
    user = User(telegram_id=540014, first_name='Sharer', created_at=player_tracking.utcnow())
    db_session.add(user)
    await db_session.commit()

    assert await invites.preview(db_session, user, 'academy_12') == {'kind': 'route', 'destination': 'academy'}
    for bad in ('academy_', 'academy_abc', 'academy_1_2'):
        with pytest.raises(HTTPException) as error:
            await invites.preview(db_session, user, bad)
        assert error.value.status_code == 404


async def test_pilot_metrics_tracks_academy_activation_and_waep(db_session):
    from app.models.gamification import SolvedPuzzle

    now = player_tracking.utcnow()
    u1 = User(telegram_id=540091, first_name='AcademyPlayer', created_at=now)
    db_session.add(u1)
    await db_session.flush()
    await invites.preview(db_session, u1, 'mk_tg_academy_2026_12_24_tg_1')
    db_session.add(SolvedPuzzle(user_id=u1.id, puzzle_id=1, solved_at=now))
    await db_session.commit()

    metrics = await player_tracking.pilot_metrics(db_session)
    assert metrics['waep_7d'] >= 1
    assert 'direct_organic' in metrics
    assert metrics['direct_organic']['registrations_total'] >= 0
    src = next(s for s in metrics['sources'] if s['campaign'] == 'mk_tg_academy_2026_12_24_tg_1')
    assert src['registrations'] == 1
    assert src['academy_active'] == 1
    assert src['players'] == 0


async def test_bot_start_records_new_player_from_content_link_only(db_session, monkeypatch):
    from app.services.telegram_bot import TelegramService
    import app.core.database as database

    class Borrowed:
        async def __aenter__(self): return db_session
        async def __aexit__(self, *args): pass
    monkeypatch.setattr(database, 'AsyncSessionLocal', Borrowed)
    old = User(telegram_id=540022, first_name='Existing', referral_code='existing22',
               created_at=player_tracking.utcnow() - timedelta(days=30))
    db_session.add(old); await db_session.commit()

    for uid in (540021, 540022):
        context = SimpleNamespace(args=[LINK], bot=SimpleNamespace(set_chat_menu_button=AsyncMock()))
        update = SimpleNamespace(effective_user=SimpleNamespace(id=uid, first_name='Reader', last_name=None, username=None, language_code='en'),
                                 message=SimpleNamespace(reply_text=AsyncMock()))
        await TelegramService.start_command(update, context)
        assert f'startapp={LINK}' in json.dumps(update.message.reply_text.call_args.kwargs['reply_markup'].to_dict())

    assert (await db_session.get(PlayerAcquisition, 540021)).campaign == LINK
    assert await db_session.get(PlayerAcquisition, 540022) is None


async def test_bot_start_uses_intent_aware_copy_for_academy_and_practice(db_session, monkeypatch):
    from app.services.telegram_bot import TelegramService
    import app.core.database as database

    class Borrowed:
        async def __aenter__(self): return db_session
        async def __aexit__(self, *args): pass
    monkeypatch.setattr(database, 'AsyncSessionLocal', Borrowed)

    for uid, param, expected_word in (
        (540051, 'mk_tg_academy_2026_12_25_tg_2', 'Academy'),
        (540052, 'mk_tg_practice_2026_12_25_tg_2', 'Free Coach'),
    ):
        context = SimpleNamespace(args=[param], bot=SimpleNamespace(set_chat_menu_button=AsyncMock()))
        update = SimpleNamespace(
            effective_user=SimpleNamespace(id=uid, first_name='Learner', last_name=None, username=None, language_code='en'),
            message=SimpleNamespace(reply_text=AsyncMock()),
        )
        await TelegramService.start_command(update, context)
        sent_text = update.message.reply_text.call_args.args[0]
        markup_json = json.dumps(update.message.reply_text.call_args.kwargs['reply_markup'].to_dict())
        assert 'Wager USDT' not in sent_text
        assert expected_word in sent_text
        assert f'startapp={param}' in markup_json
        assert (await db_session.get(PlayerAcquisition, uid)).campaign == param


async def test_player_metrics_endpoint_accepts_readonly_metrics_token_only(client, monkeypatch):
    from app.api.v1 import deps

    settings = get_settings()
    monkeypatch.setattr(settings, 'TESTING', False)
    monkeypatch.setattr(settings, 'ENV', 'production')
    deps._auth_fail_memory.clear()

    valid_token = 'm' * 32
    monkeypatch.setenv('METRICS_READ_TOKEN', valid_token)

    # Unauthenticated request in production mode is rejected
    unauth = await client.get('/api/v1/admin/player-metrics')
    assert unauth.status_code == 401

    # Wrong token is rejected
    bad = await client.get('/api/v1/admin/player-metrics', headers={'X-Metrics-Token': 'x' * 32})
    assert bad.status_code == 401

    # Weak (<24 chars) configured token is rejected even if matched
    monkeypatch.setenv('METRICS_READ_TOKEN', 'short-token-123')
    weak = await client.get('/api/v1/admin/player-metrics', headers={'X-Metrics-Token': 'short-token-123'})
    assert weak.status_code == 401

    # Valid >=24-char token succeeds via X-Metrics-Token and Authorization: Bearer
    monkeypatch.setenv('METRICS_READ_TOKEN', valid_token)
    ok_header = await client.get('/api/v1/admin/player-metrics', headers={'X-Metrics-Token': valid_token})
    assert ok_header.status_code == 200
    body = ok_header.json()
    assert 'waep_7d' in body and 'sources' in body

    ok_bearer = await client.get('/api/v1/admin/player-metrics', headers={'Authorization': f'Bearer {valid_token}'})
    assert ok_bearer.status_code == 200

    # Strictly read-only: METRICS_READ_TOKEN MUST NOT unlock admin write endpoints
    write_attempt = await client.post(
        '/api/v1/admin/player-campaigns',
        json={'campaign': 'unauthorized_probe', 'destination': 'home'},
        headers={'X-Metrics-Token': valid_token, 'Authorization': f'Bearer {valid_token}'},
    )
    assert write_attempt.status_code == 401


async def test_send_notification_forwards_reply_markup_for_scheduler_and_invites(monkeypatch):
    import asyncio
    from telegram import InlineKeyboardButton, InlineKeyboardMarkup
    from app.services import telegram_bot
    from app.services.telegram_bot import TelegramService

    monkeypatch.setattr(telegram_bot.settings, 'TELEGRAM_BOT_TOKEN', 'test-bot-token')
    mock_bot = SimpleNamespace(send_message=AsyncMock())
    monkeypatch.setattr(TelegramService, 'application', SimpleNamespace(bot=mock_bot))
    markup = InlineKeyboardMarkup([[InlineKeyboardButton('Play', url='https://t.me/chess_matbot')]])

    await TelegramService.send_notification(540099, '<b>Hello</b>', reply_markup=markup)
    await asyncio.sleep(0)

    mock_bot.send_message.assert_awaited_once_with(
        chat_id=540099,
        text='<b>Hello</b>',
        parse_mode='HTML',
        reply_markup=markup,
    )
