from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.v1.deps import get_current_user, rate_limit
from app.core.database import get_db
from app.services.gamification_service import GamificationService
from app.models.user import User
from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta

router = APIRouter()


@router.get("/engagement/catalog")
async def engagement_catalog():
    """Public launch contract; lets channel tooling verify the live offer."""
    from app.services.engagement_campaign import catalog
    return catalog()


@router.get("/engagement/status")
async def engagement_status(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from app.services.engagement_campaign import status
    return await status(db, current_user)


@router.post("/engagement/{action}", dependencies=[Depends(rate_limit(12, 60))])
async def engagement_action(action: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from app.services.engagement_campaign import CampaignError, enroll, claim
    if action not in {"join", "claim"}:
        raise HTTPException(status_code=404, detail="Unknown campaign action")
    try:
        return await (enroll if action == "join" else claim)(db, current_user)
    except CampaignError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail=str(exc)) from None

class UserTaskResponse(BaseModel):
    id: int
    task_id: int
    progress: int
    completed: bool
    claimed: bool
    title_key: str
    description_key: str
    xp_reward: int
    gram_reward_nano: str = "0"
    gram_reward_mode: str = "claim"
    target_count: int
    icon: Optional[str] = None
    is_daily: bool = False
    task_type: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

@router.get("/tasks", response_model=List[UserTaskResponse])
async def get_my_tasks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get or create daily tasks for the user and return details."""
    from sqlalchemy import select
    from app.models.gamification import Task, UserTask

    # Verify tasks generated
    await GamificationService.get_or_create_daily_tasks(db, current_user.id)
    await GamificationService.get_or_create_achievements(db, current_user.id)

    # Fetch with joined details
    result = await db.execute(
        select(UserTask, Task)
        .join(Task, UserTask.task_id == Task.id)
        .where(UserTask.user_id == current_user.id)
    )

    tasks_list = []
    from app.services.gram_rewards import task_reward_nano
    from app.models.gamification import TaskType
    for user_task, task_def in result.all():
        tt_val = task_def.task_type.value if hasattr(task_def.task_type, "value") else str(task_def.task_type or "")
        tasks_list.append(UserTaskResponse(
            id=user_task.id,
            task_id=user_task.task_id,
            progress=user_task.progress,
            completed=user_task.completed,
            claimed=user_task.claimed,
            title_key=task_def.title_key,
            description_key=task_def.description_key,
            xp_reward=task_def.xp_reward,
            gram_reward_nano=str(task_reward_nano(task_def)),
            gram_reward_mode="referral" if task_def.task_type == TaskType.REFER else "claim",
            target_count=task_def.target_count,
            icon=task_def.icon,
            is_daily=bool(task_def.is_daily),
            task_type=tt_val,
        ))
    return tasks_list

@router.post("/tasks/{task_id}/claim", dependencies=[Depends(rate_limit(12, 60))])
async def claim_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Claim a completed task reward."""
    updated_user, message = await GamificationService.claim_task(db, current_user.id, task_id)
    
    if not updated_user:
        raise HTTPException(status_code=400, detail=message)
        
    from app.services.gram_rewards import earned_gram_nano
    return {"status": "success", "new_xp": updated_user.xp, "new_level": updated_user.level,
            "gram_rewards_nano": str(await earned_gram_nano(db, current_user.id))}

@router.post("/tasks/{task_id}/verify", dependencies=[Depends(rate_limit(12, 60))])
async def verify_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Verify a subscription task status by checking Telegram channel/group membership.
    """
    from app.models.gamification import Task, UserTask
    from sqlalchemy import select, and_
    from app.services.gram_rewards import verify_channel_membership

    definition = (await db.execute(select(Task).where(Task.id == task_id))).scalars().first()
    if not definition:
        raise HTTPException(status_code=404, detail="Task definition not found")
    if definition.title_key in {"join_channel", "join_chat"}:
        try:
            joined = await verify_channel_membership(current_user.telegram_id, definition.title_key)
        except Exception:
            raise HTTPException(status_code=503, detail="Membership verification temporarily unavailable. Please try again.")
        if not joined:
            raise HTTPException(status_code=400, detail="Join the required channel or group before verifying.")
    elif definition.title_key != "add_to_home_screen":
        raise HTTPException(status_code=400, detail="This task cannot be verified here")

    # External verification finishes before row locks. Installation is a
    # client-reported one-time action; it is never described as server proof.
    user_task = (await db.execute(select(UserTask).where(and_(
        UserTask.user_id == current_user.id, UserTask.task_id == task_id,
    )).with_for_update().execution_options(populate_existing=True))).scalars().first()
    if not user_task:
        raise HTTPException(status_code=404, detail="Task not found or not assigned")
    user_task.progress = 1
    user_task.completed = True
    await db.commit()
    return {"status": "success", "completed": True}

@router.put("/language")
async def update_language(
    language: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update user's preferred language."""
    if language not in ['en', 'es', 'fr', 'de', 'ru', 'pt', 'zh', 'hi', 'ar', 'ja']:
        raise HTTPException(status_code=400, detail="Invalid language code")
    
    current_user.preferred_language = language
    await db.commit()
    return {"status": "success", "language": language}


# Coarse timezone buckets used to time the daily-arena heads-up; must match
# app.services.arena_targeting.REGION_OFFSETS.
VALID_REGIONS = {"americas", "europe_africa", "mena_sasia", "apac"}


@router.put("/region")
async def update_region(
    region: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Set the user's self-declared region (used to time arena heads-up)."""
    if region not in VALID_REGIONS:
        raise HTTPException(status_code=400, detail="Invalid region")
    current_user.region = region
    await db.commit()
    return {"status": "success", "region": region}


@router.put("/arena-notifications")
async def update_arena_notifications(
    enabled: bool = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Toggle the daily-arena heads-up opt-out for the current user."""
    current_user.arena_notifications = enabled
    await db.commit()
    return {"status": "success", "arena_notifications": enabled}

class LessonUnlockRequest(BaseModel):
    lesson_id: str

class AcademyTaskCompleteRequest(BaseModel):
    task_type: str  # 'lesson' or 'puzzle'
    item_id: Optional[str] = ""

@router.post("/premium/upgrade-with-xp")
async def upgrade_premium_with_xp(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Upgrade the current user to premium by spending 500 XP."""
    updated_user, message = await GamificationService.upgrade_premium_with_xp(db, current_user)
    if not updated_user:
        raise HTTPException(status_code=400, detail=message)
    return {
        "status": "success",
        "new_xp": updated_user.xp,
        "is_premium": updated_user.is_premium_active,
        "premium_tier": updated_user.premium_tier
    }

@router.post("/academy/unlock-lesson")
async def unlock_lesson(
    req: LessonUnlockRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Unlock an advanced lesson by spending 100 XP."""
    updated_user, message = await GamificationService.unlock_lesson(db, current_user, req.lesson_id)
    if not updated_user:
        raise HTTPException(status_code=400, detail=message)
    return {
        "status": "success",
        "new_xp": updated_user.xp,
        "lesson_id": req.lesson_id
    }

@router.get("/academy/state")
async def get_academy_state(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve all academy state (lessons and puzzles) in a single request."""
    from sqlalchemy import select
    from app.models.gamification import UnlockedLesson, SolvedPuzzle, UnlockedPuzzle
    from app.core.puzzles import CHESS_PUZZLES
    
    # 1. Unlocked Lessons
    unlock_lesson_res = await db.execute(
        select(UnlockedLesson).where(UnlockedLesson.user_id == current_user.id)
    )
    unlocked_lessons = [ul.lesson_id for ul in unlock_lesson_res.scalars().all()]
    
    # 2. Completed Lessons
    completed_lessons = await GamificationService.get_completed_academy_tasks(current_user, "lesson")
    
    # 3. Puzzles
    solved_res = await db.execute(
        select(SolvedPuzzle.puzzle_id).where(SolvedPuzzle.user_id == current_user.id)
    )
    solved_ids = set(solved_res.scalars().all())

    unlock_puzzle_res = await db.execute(
        select(UnlockedPuzzle.puzzle_id).where(UnlockedPuzzle.user_id == current_user.id)
    )
    unlocked_puzzle_ids = set(unlock_puzzle_res.scalars().all())

    daily = get_daily_puzzle()
    today_str = datetime.now(timezone.utc).date().isoformat()
    daily_solved = await _is_daily_puzzle_solved(db, current_user.telegram_id, today_str)
    
    puzzles_list = []
    for p in CHESS_PUZZLES:
        id = p["id"]
        is_solved = id in solved_ids
        is_sequential_locked = False
        if id > 1 and (id - 1) not in solved_ids:
            is_sequential_locked = True
            
        is_premium_locked = False
        is_xp_locked = False
        xp_cost = 0
        
        if id <= 10:
            pass
        elif 11 <= id <= 29:
            if not current_user.is_premium_active and id not in unlocked_puzzle_ids:
                is_xp_locked = True
                xp_cost = 200 + (id - 11) * 50
        else:
            if not current_user.is_premium_active:
                is_premium_locked = True
                
        puzzles_list.append({
            "id": id,
            "title": p["title"],
            "description": p["description"],
            "xp_reward": p["xp_reward"],
            "move_count": len(p["solution"]),
            "is_solved": is_solved,
            "is_sequential_locked": is_sequential_locked,
            "is_premium_locked": is_premium_locked,
            "is_xp_locked": is_xp_locked,
            "xp_cost": xp_cost
        })
        
    return {
        "unlocked_lessons": unlocked_lessons,
        "completed_lessons": completed_lessons,
        "puzzles": puzzles_list,
        "daily_challenge": {
            "date": today_str,
            "id": daily["id"],
            "title": daily["title"],
            "stage": daily.get("stage", 2),
            "stage_name": daily.get("stage_name", "Intermediate"),
            "theme": daily.get("theme", "Tactics"),
            "difficulty": daily.get("difficulty", 2),
            "description": daily["description"],
            "xp_reward": DAILY_CHALLENGE_XP,
            "move_count": len(daily["solution"]),
            "already_solved": daily_solved,
        },
    }


@router.get("/academy/unlocked-lessons")
async def get_unlocked_lessons(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve all lesson IDs unlocked by the current user."""
    from sqlalchemy import select
    from app.models.gamification import UnlockedLesson
    result = await db.execute(
        select(UnlockedLesson).where(UnlockedLesson.user_id == current_user.id)
    )
    unlocks = result.scalars().all()
    return [unlock.lesson_id for unlock in unlocks]

@router.get("/academy/completed-lessons")
async def get_completed_lessons(
    current_user: User = Depends(get_current_user)
):
    """Retrieve all lesson IDs completed by the current user."""
    return await GamificationService.get_completed_academy_tasks(current_user, "lesson")


@router.post("/academy/complete-task")
async def complete_academy_task(
    req: AcademyTaskCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Award 50 XP to the user for completing an academy lesson or puzzle."""
    updated_user, message = await GamificationService.complete_academy_task(
        db, current_user, req.task_type, req.item_id
    )
    
    if message == "Success":
        updated_user = await GamificationService.update_study_streak(db, updated_user)
        await db.commit()
    return {
        "status": "success",
        "new_xp": updated_user.xp,
        "new_level": updated_user.level
    }

from app.core.puzzles import get_daily_puzzle

DAILY_CHALLENGE_XP = 75


class PuzzleVerifyRequest(BaseModel):
    move: str
    move_index: int = 0
    prior_moves: List[str] = Field(default_factory=list)


def _uci_matches(submitted: str, expected: str) -> bool:
    s = submitted.strip().lower()
    e = expected.strip().lower()
    if len(s) not in (4, 5):
        return False
    if len(e) == 5:
        return s == e
    return s == e or s[:4] == e[:4]


def _validate_puzzle_step(solution: List[str], req: PuzzleVerifyRequest) -> dict:
    if req.move_index < 0 or req.move_index >= len(solution) or req.move_index % 2 != 0:
        raise HTTPException(status_code=400, detail="Invalid move sequence.")
    if len(req.prior_moves) != req.move_index:
        raise HTTPException(status_code=400, detail="Invalid prior move sequence.")
    for idx, prev_move in enumerate(req.prior_moves):
        if not _uci_matches(prev_move, solution[idx]):
            raise HTTPException(status_code=400, detail="Invalid prior move sequence.")
    if not _uci_matches(req.move, solution[req.move_index]):
        raise HTTPException(status_code=400, detail="Incorrect move. Try again!")
    if req.move_index + 1 < len(solution):
        return {
            "solved": False,
            "reply_move": solution[req.move_index + 1].strip().lower(),
            "next_move_index": req.move_index + 2,
            "completed_player_moves": (req.move_index // 2) + 1,
            "total_player_moves": (len(solution) + 1) // 2,
        }
    return {"solved": True}


async def _is_daily_puzzle_solved(db: AsyncSession, telegram_id: int, day_str: str) -> bool:
    from sqlalchemy import select, and_
    from app.models.xp_transaction import XpTransaction
    res = await db.execute(
        select(XpTransaction.id).where(
            and_(
                XpTransaction.user_id == telegram_id,
                XpTransaction.reason == "academy_daily",
                XpTransaction.reference_id == f"daily:{day_str}",
            )
        ).limit(1)
    )
    return res.scalars().first() is not None


@router.get("/academy/daily")
async def get_daily_challenge(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Return the un-gated daily multi-move tactical challenge (accessible to all players)."""
    today_str = datetime.now(timezone.utc).date().isoformat()
    daily = get_daily_puzzle()
    already_solved = await _is_daily_puzzle_solved(db, current_user.telegram_id, today_str)
    return {
        "date": today_str,
        "already_solved": already_solved,
        "id": daily["id"],
        "title": daily["title"],
        "stage": daily.get("stage", 2),
        "stage_name": daily.get("stage_name", "Intermediate"),
        "theme": daily.get("theme", "Tactics"),
        "difficulty": daily.get("difficulty", 2),
        "description": daily["description"],
        "coach_theory": daily.get("coach_theory"),
        "fen": daily["fen"],
        "xp_reward": DAILY_CHALLENGE_XP,
        "move_count": len(daily["solution"]),
        "hints_allowed": True,
    }


@router.get("/academy/daily/hint")
async def get_daily_challenge_hint(
    move_index: int = 0,
    current_user: User = Depends(get_current_user),
):
    """Return hint for the current ply of the un-gated daily challenge."""
    _ = current_user
    daily = get_daily_puzzle()
    sol = daily["solution"]
    idx = move_index if 0 <= move_index < len(sol) and move_index % 2 == 0 else 0
    return {
        "from": sol[idx].strip().lower()[:2],
        "hint_text": daily.get("hint_text", "Scan forcing checks first to narrow your opponent's replies."),
    }


@router.post("/academy/daily/verify", dependencies=[Depends(rate_limit(limit=12, window=60))])
async def verify_daily_challenge(
    req: PuzzleVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Incrementally verify the un-gated daily multi-move challenge and award daily XP once per UTC day."""
    from sqlalchemy import select
    res_user = await db.execute(select(User).where(User.id == current_user.id).with_for_update())
    locked_user = res_user.scalars().first()
    if not locked_user:
        raise HTTPException(status_code=404, detail="User not found")

    daily = get_daily_puzzle()
    step = _validate_puzzle_step(daily["solution"], req)
    if not step["solved"]:
        return {"status": "continue", **step}

    today_str = datetime.now(timezone.utc).date().isoformat()
    if await _is_daily_puzzle_solved(db, locked_user.telegram_id, today_str):
        return {
            "status": "success",
            "solved": True,
            "already_solved": True,
            "new_xp": locked_user.xp,
            "new_level": locked_user.level,
            "new_elo": locked_user.elo,
            "explanation": daily.get("explanation", "Excellent! You solved today's tactical challenge."),
        }

    updated_user = await GamificationService.add_xp(
        db,
        locked_user,
        DAILY_CHALLENGE_XP,
        trigger_kickback=True,
        apply_booster=True,
        commit=False,
        reason="academy_daily",
        reference_id=f"daily:{today_str}",
    )
    updated_user = await GamificationService.update_study_streak(db, updated_user)
    await db.commit()
    return {
        "status": "success",
        "solved": True,
        "already_solved": False,
        "new_xp": updated_user.xp,
        "new_level": updated_user.level,
        "new_elo": updated_user.elo,
        "explanation": daily.get("explanation", "Excellent! You solved today's tactical challenge."),
    }

@router.get("/academy/puzzles")
async def get_puzzles(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all 100 puzzles with solved status, locks, and progressive unlock costs."""
    from app.core.puzzles import CHESS_PUZZLES
    from app.models.gamification import SolvedPuzzle, UnlockedPuzzle
    from sqlalchemy import select
    
    result = await db.execute(
        select(SolvedPuzzle.puzzle_id).where(SolvedPuzzle.user_id == current_user.id)
    )
    solved_ids = set(result.scalars().all())

    unlock_res = await db.execute(
        select(UnlockedPuzzle.puzzle_id).where(UnlockedPuzzle.user_id == current_user.id)
    )
    unlocked_ids = set(unlock_res.scalars().all())
    
    puzzles_list = []
    for p in CHESS_PUZZLES:
        id = p["id"]
        is_solved = id in solved_ids
        
        # 1. Sequential Progression Check
        is_sequential_locked = False
        if id > 1 and (id - 1) not in solved_ids:
            is_sequential_locked = True
            
        # 2. Gating and Unlock check
        is_premium_locked = False
        is_xp_locked = False
        xp_cost = 0
        
        if id <= 10:
            # Free tier
            pass
        elif 11 <= id <= 29:
            # XP Unlock tier
            if not current_user.is_premium_active and id not in unlocked_ids:
                is_xp_locked = True
                xp_cost = 200 + (id - 11) * 50
        else:
            # Premium tier
            if not current_user.is_premium_active:
                is_premium_locked = True
                
        puzzles_list.append({
            "id": id,
            "title": p["title"],
            "theme": p.get("theme", "Tactics"),
            "stage": p.get("stage", 1),
            "stage_name": p.get("stage_name", "Novice"),
            "difficulty": p.get("difficulty", 1),
            "description": p["description"],
            "xp_reward": p["xp_reward"],
            "is_solved": is_solved,
            "is_sequential_locked": is_sequential_locked,
            "is_premium_locked": is_premium_locked,
            "is_xp_locked": is_xp_locked,
            "xp_cost": xp_cost
        })
        
    return puzzles_list

@router.get("/academy/puzzles/{puzzle_id}")
async def get_puzzle_by_id(
    puzzle_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve single puzzle details after verifying gating rules."""
    from app.core.puzzles import CHESS_PUZZLES
    from sqlalchemy import select, and_
    
    if puzzle_id > 1:
        # Sequential progression check
        from app.models.gamification import SolvedPuzzle
        solved_check = await db.execute(
            select(SolvedPuzzle).where(
                and_(SolvedPuzzle.user_id == current_user.id, SolvedPuzzle.puzzle_id == puzzle_id - 1)
            )
        )
        if not solved_check.scalars().first():
            raise HTTPException(
                status_code=403,
                detail="You must solve the previous tactical level first."
            )
            
    if 11 <= puzzle_id <= 29:
        if not current_user.is_premium_active:
            from app.models.gamification import UnlockedPuzzle
            unlocked_check = await db.execute(
                select(UnlockedPuzzle).where(
                    and_(UnlockedPuzzle.user_id == current_user.id, UnlockedPuzzle.puzzle_id == puzzle_id)
                )
            )
            if not unlocked_check.scalars().first():
                raise HTTPException(
                    status_code=403,
                    detail="You need to unlock this level using XP or upgrade to Premium."
                )
                
    if puzzle_id >= 30:
        if not current_user.is_premium_active:
            raise HTTPException(
                status_code=403,
                detail="Premium subscription required to access this tactical level."
            )
        
    for p in CHESS_PUZZLES:
        if p["id"] == puzzle_id:
            return {
                "id": p["id"],
                "title": p["title"],
                "stage": p.get("stage", 1),
                "stage_name": p.get("stage_name", "Novice"),
                "theme": p.get("theme", "Tactics"),
                "difficulty": p.get("difficulty", 1),
                "description": p["description"],
                "coach_theory": p.get("coach_theory"),
                "fen": p["fen"],
                "xp_reward": p["xp_reward"],
                "move_count": len(p["solution"])
            }
            
@router.get("/academy/puzzles/{puzzle_id}/hint")
async def get_puzzle_hint(
    puzzle_id: int,
    move_index: int = 0,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve hint for a puzzle. Returns the starting square of the correct move and the coach's textual tip."""
    from app.core.puzzles import CHESS_PUZZLES
    from sqlalchemy import select, and_
    
    if puzzle_id > 20 and not current_user.is_premium_active:
        from app.models.gamification import UnlockedPuzzle
        unlocked_check = await db.execute(
            select(UnlockedPuzzle).where(
                and_(UnlockedPuzzle.user_id == current_user.id, UnlockedPuzzle.puzzle_id == puzzle_id)
            )
        )
        if not unlocked_check.scalars().first():
            raise HTTPException(status_code=403, detail="Unlock this level or upgrade to Premium to receive Grandmaster hints.")
        
    for p in CHESS_PUZZLES:
        if p["id"] == puzzle_id:
            sol = p["solution"]
            idx = move_index if 0 <= move_index < len(sol) and move_index % 2 == 0 else 0
            solution_move = sol[idx].strip().lower()
            return {
                "from": solution_move[:2],
                "hint_text": p.get("hint_text", "Focus on creating an unstoppable attack on the target.")
            }
            
    raise HTTPException(status_code=404, detail="Puzzle not found")

@router.post("/academy/puzzles/{puzzle_id}/unlock")
async def unlock_puzzle_endpoint(
    puzzle_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Unlock a tactics level using progressive XP."""
    updated_user, message = await GamificationService.unlock_puzzle(db, current_user, puzzle_id)
    if not updated_user:
        raise HTTPException(status_code=400, detail=message)
    return {
        "status": "success",
        "new_xp": updated_user.xp,
        "puzzle_id": puzzle_id
    }

@router.post("/academy/puzzles/{puzzle_id}/verify", dependencies=[Depends(rate_limit(limit=12, window=60))])
async def verify_puzzle_solution(
    puzzle_id: int,
    req: PuzzleVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Verify moves solution after checking locks, and credits ELO & XP."""
    from app.core.puzzles import CHESS_PUZZLES
    
    # 1. Re-fetch user with write lock to prevent race conditions during ELO/XP updates
    from sqlalchemy import select, and_
    user_stmt = select(User).where(User.id == current_user.id).with_for_update()
    res_user = await db.execute(user_stmt)
    locked_user = res_user.scalars().first()
    if not locked_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if puzzle_id > 1:
        # Sequential progression check
        from app.models.gamification import SolvedPuzzle
        solved_check = await db.execute(
            select(SolvedPuzzle).where(
                and_(SolvedPuzzle.user_id == locked_user.id, SolvedPuzzle.puzzle_id == puzzle_id - 1)
            )
        )
        if not solved_check.scalars().first():
            raise HTTPException(
                status_code=403,
                detail="You must solve the previous tactical level first."
            )
            
    if 11 <= puzzle_id <= 29:
        if not locked_user.is_premium_active:
            from app.models.gamification import UnlockedPuzzle
            unlocked_check = await db.execute(
                select(UnlockedPuzzle).where(
                    and_(UnlockedPuzzle.user_id == locked_user.id, UnlockedPuzzle.puzzle_id == puzzle_id)
                )
            )
            if not unlocked_check.scalars().first():
                raise HTTPException(
                    status_code=403,
                    detail="You need to unlock this level using XP or upgrade to Premium."
                )
                
    if puzzle_id >= 30:
        if not locked_user.is_premium_active:
            raise HTTPException(
                status_code=403,
                detail="Premium subscription required to access this tactical level."
            )
        
    target_puzzle = None
    for p in CHESS_PUZZLES:
        if p["id"] == puzzle_id:
            target_puzzle = p
            break
            
    if not target_puzzle:
        raise HTTPException(status_code=404, detail="Puzzle not found")

    # Incremental multi-move server-side validation (never exposes full solution to client)
    step = _validate_puzzle_step(target_puzzle["solution"], req)
    if not step["solved"]:
        return {"status": "continue", **step}
        
    # Deduplicate to prevent puzzle ELO/XP farming
    from app.services.session_manager import SessionManager
    from app.models.gamification import SolvedPuzzle
    session_mgr = SessionManager()
    redis_key = f"user:solved_puzzles:{locked_user.telegram_id}"
    
    # DB check as primary source of truth (inside user write lock)
    db_check = await db.execute(
        select(SolvedPuzzle).where(
            and_(
                SolvedPuzzle.user_id == locked_user.id,
                SolvedPuzzle.puzzle_id == puzzle_id
            )
        )
    )
    already_solved_db = db_check.scalars().first() is not None

    already_solved_redis = False
    if session_mgr.redis and not session_mgr._use_memory:
        try:
            already_solved_redis = await session_mgr.redis.sismember(redis_key, str(puzzle_id))
        except Exception:
            pass

    if (not session_mgr.redis or session_mgr._use_memory) or already_solved_redis is None:
        if not hasattr(GamificationService, "_solved_puzzles"):
            GamificationService._solved_puzzles = set()
        mem_key = f"{locked_user.telegram_id}:{puzzle_id}"
        already_solved_redis = mem_key in GamificationService._solved_puzzles

    already_solved = already_solved_db or already_solved_redis

    if already_solved:
        # If solved in DB but not in memory/Redis (e.g. cold start), backfill them
        if not already_solved_redis:
            if session_mgr.redis and not session_mgr._use_memory:
                try:
                    await session_mgr.redis.sadd(redis_key, str(puzzle_id))
                except Exception:
                    pass
            else:
                if not hasattr(GamificationService, "_solved_puzzles"):
                    GamificationService._solved_puzzles = set()
                mem_key = f"{locked_user.telegram_id}:{puzzle_id}"
                GamificationService._solved_puzzles.add(mem_key)

        return {
            "status": "success",
            "solved": True,
            "new_xp": locked_user.xp,
            "new_level": locked_user.level,
            "new_elo": locked_user.elo,
            "message": "Already solved. No additional XP/ELO rewarded.",
            "explanation": target_puzzle.get("explanation", "Excellent! You found the winning tactical pattern.")
        }

    # Save solved puzzle to database
    solved_record = SolvedPuzzle(user_id=locked_user.id, puzzle_id=puzzle_id)
    db.add(solved_record)

    # Add to Redis set
    if session_mgr.redis and not session_mgr._use_memory:
        try:
            await session_mgr.redis.sadd(redis_key, str(puzzle_id))
        except Exception:
            pass
    else:
        if not hasattr(GamificationService, "_solved_puzzles"):
            GamificationService._solved_puzzles = set()
        mem_key = f"{locked_user.telegram_id}:{puzzle_id}"
        GamificationService._solved_puzzles.add(mem_key)

    # Award ELO (+5) and XP (puzzle reward)
    locked_user.elo += 5
    updated_user = await GamificationService.add_xp(db, locked_user, target_puzzle["xp_reward"], trigger_kickback=True, apply_booster=True, commit=False)
    
    # Track completion in user tasks: complete task type puzzle
    await GamificationService.update_task_progress(db, locked_user.id, "login", increment=0, commit=False) # dummy keep db hot
    
    # Update study streak
    updated_user = await GamificationService.update_study_streak(db, updated_user)
    
    await db.commit()
    
    return {
        "status": "success",
        "solved": True,
        "new_xp": updated_user.xp,
        "new_level": updated_user.level,
        "new_elo": updated_user.elo,
        "explanation": target_puzzle.get("explanation", "Excellent! You found the winning tactical pattern.")
    }




class XpTransactionItem(BaseModel):
    id: int
    amount: int
    reason: str
    reference_id: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

@router.get("/xp-transactions", response_model=List[XpTransactionItem])
async def get_xp_transactions(
    page: int = 1,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get the authenticated user's XP ledger logs.
    """
    from app.models.xp_transaction import XpTransaction
    from sqlalchemy import select, desc
    
    offset = (page - 1) * limit
    result = await db.execute(
        select(XpTransaction)
        .where(XpTransaction.user_id == current_user.telegram_id)
        .order_by(desc(XpTransaction.created_at))
        .offset(offset)
        .limit(limit)
    )
    txs = result.scalars().all()
    return txs

class DailyCheckinStatus(BaseModel):
    can_claim_today: bool
    current_streak: int
    last_checkin_date: Optional[datetime] = None
    rewards: List[int]

class DailyCheckinClaimResponse(BaseModel):
    status: str
    message: str
    xp_granted: int
    new_streak: int

DAILY_CHECKIN_REWARDS = [50, 100, 150, 200, 250, 300, 1000]

@router.get("/daily-checkin/status", response_model=DailyCheckinStatus)
async def get_daily_checkin_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    today = now.date()
    
    can_claim_today = True
    current_streak = current_user.checkin_streak or 0
    last_checkin = current_user.last_checkin_date

    if last_checkin:
        last_checkin_date = last_checkin.date()
        if last_checkin_date == today:
            can_claim_today = False
        elif last_checkin_date < today - timedelta(days=1):
            # Streak broken
            current_streak = 0
            
    return DailyCheckinStatus(
        can_claim_today=can_claim_today,
        current_streak=current_streak,
        last_checkin_date=current_user.last_checkin_date,
        rewards=DAILY_CHECKIN_REWARDS
    )

@router.post("/daily-checkin/claim", response_model=DailyCheckinClaimResponse)
async def claim_daily_checkin(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    today = now.date()
    
    current_streak = current_user.checkin_streak or 0
    last_checkin = current_user.last_checkin_date

    if last_checkin:
        last_checkin_date = last_checkin.date()
        if last_checkin_date == today:
            raise HTTPException(status_code=400, detail="Already claimed today")
        elif last_checkin_date < today - timedelta(days=1):
            # Streak broken
            current_streak = 0

    reward_index = current_streak % len(DAILY_CHECKIN_REWARDS)
    xp_reward = DAILY_CHECKIN_REWARDS[reward_index]
    
    current_user.checkin_streak = current_streak + 1
    current_user.last_checkin_date = now
    
    await GamificationService.add_xp(
        db=db, 
        user=current_user, 
        amount=xp_reward, 
        reason=f"daily_checkin_day_{reward_index + 1}",
        commit=False
    )
    await db.commit()
    
    return DailyCheckinClaimResponse(
        status="success",
        message="Daily check-in claimed",
        xp_granted=xp_reward,
        new_streak=current_user.checkin_streak
    )

class AchievementResponse(BaseModel):
    id: int
    code: str
    title: str
    description: str
    icon: str
    xp_reward: int
    unlocked: bool
    unlocked_at: Optional[datetime] = None

class ThemeResponse(BaseModel):
    id: int
    code: str
    theme_type: str
    name: str
    description: str
    price_xp: int
    css_class: Optional[str] = None
    owned: bool

@router.get("/achievements", response_model=List[AchievementResponse])
async def get_achievements(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.gamification import Achievement, UserAchievement
    from sqlalchemy import select

    # We evaluate first to see if any new ones unlock instantly
    await GamificationService.evaluate_achievements(db, current_user.id)

    ach_res = await db.execute(select(Achievement))
    achievements = ach_res.scalars().all()

    ua_res = await db.execute(select(UserAchievement).where(UserAchievement.user_id == current_user.id))
    unlocked_map = {ua.achievement_id: ua.unlocked_at for ua in ua_res.scalars().all()}

    return [
        AchievementResponse(
            id=a.id,
            code=a.code,
            title=a.title,
            description=a.description,
            icon=a.icon,
            xp_reward=a.xp_reward,
            unlocked=a.id in unlocked_map,
            unlocked_at=unlocked_map.get(a.id)
        )
        for a in achievements
    ]

@router.get("/themes", response_model=List[ThemeResponse])
async def get_themes(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.gamification import Theme, UserInventory
    from sqlalchemy import select

    theme_res = await db.execute(select(Theme))
    themes = theme_res.scalars().all()

    inv_res = await db.execute(select(UserInventory).where(UserInventory.user_id == current_user.id))
    owned_ids = {inv.theme_id for inv in inv_res.scalars().all()}

    return [
        ThemeResponse(
            id=t.id,
            code=t.code,
            theme_type=t.theme_type.value if hasattr(t.theme_type, 'value') else t.theme_type,
            name=t.name,
            description=t.description,
            price_xp=t.price_xp,
            css_class=t.css_class,
            owned=(t.id in owned_ids or t.code == "default")
        )
        for t in themes
    ]

class BuyThemeRequest(BaseModel):
    theme_code: str

@router.post("/themes/buy")
async def buy_theme(
    req: BuyThemeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    theme = await GamificationService.unlock_theme(db, current_user.id, req.theme_code)
    return {"status": "success", "message": f"Unlocked theme {theme.name}"}

