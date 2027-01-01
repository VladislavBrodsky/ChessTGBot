import asyncio
import logging
import random
from datetime import datetime, timezone
from sqlalchemy import select
from app.core.async_errors import LoopOutageMonitor
from app.core.config import get_settings
from app.models.user import User
from app.services.telegram_bot import TelegramService
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo

settings = get_settings()
logger = logging.getLogger(__name__)

# Schedule: Monday (0), Wednesday (2), Friday (4)
SCHEDULED_DAYS = {0, 2, 4}
SCHEDULED_HOUR = 15
SCHEDULED_MINUTE = 0

# To prevent sending multiple times a day
_last_sent_date = None

VIRAL_MESSAGES = {
    "en": [
        "♟️ <b>The clock is part of the challenge.</b>\n\nChoose a 1, 3, 5, or 10-minute clock in the lobby or jump into today's free +75 XP Daily Tactical Challenge.\n\nOptional USDT matches are 18+ where permitted. You can lose your stake.",
        "🎓 <b>Today's Daily Tactical Challenge is live (+75 XP).</b>\n\nCalculate the forcing multi-move continuation in the free Web3Chess Academy. Levels 1–10 are open free, and earned XP unlocks higher stages.",
        "🤖 <b>Warm up against Free Coach, then inspect your moves.</b>\n\nPlay unlimited free practice games on Easy, Medium, or Hard and step through Stockfish post-game review before entering live blitz."
    ],
    "ru": [
        "♟️ <b>Часы — часть игры.</b>\n\nВыбери контроль 1, 3, 5 или 10 минут в лобби или реши бесплатную тактическую задачу дня (+75 XP).\n\nМатчи в USDT доступны с 18 лет там, где это разрешено. Ставку можно потерять.",
        "🎓 <b>Тактическая задача дня уже открыта (+75 XP).</b>\n\nНайди форсированную комбинацию в несколько ходов в бесплатной Академии Web3Chess. Уровни 1–10 бесплатны, а XP открывает следующие этапы.",
        "🤖 <b>Разомнись с Бесплатным тренером и разбери партию.</b>\n\nИграй без ограничений на уровнях Лёгкий, Средний или Сложный и проверяй ключевые ходы через послематчевый разбор Stockfish."
    ],
    "es": [
        "♟️ <b>El reloj también forma parte del reto.</b>\n\nElige un ritmo de 1, 3, 5 o 10 minutos en el lobby o resuelve el reto táctico diario gratuito (+75 XP).\n\nLos encuentros opcionales con USDT son para mayores de 18 años donde estén permitidos. Puedes perder tu apuesta.",
        "🎓 <b>El reto táctico diario ya está disponible (+75 XP).</b>\n\nCalcula la combinación forzada de varias jugadas en la Academia gratuita de Web3Chess. Los niveles 1–10 son gratis y el XP desbloquea nuevas etapas.",
        "🤖 <b>Calienta contra el Entrenador gratuito y revisa tus jugadas.</b>\n\nJuega partidas de práctica ilimitadas en Fácil, Medio o Difícil y analiza los momentos clave con Stockfish antes de entrar al blitz en vivo."
    ]
}

BUTTON_LABELS = {
    "en": ("♟️ Play a Match", "🎓 Daily Puzzle (+75 XP)"),
    "ru": ("♟️ Играть матч", "🎓 Задача дня (+75 XP)"),
    "es": ("♟️ Jugar partida", "🎓 Reto diario (+75 XP)"),
}

def _get_lang_messages(lang: str) -> list[str]:
    # Fallback to English if language not specifically translated here
    return VIRAL_MESSAGES.get(lang, VIRAL_MESSAGES["en"])

async def broadcast_marketing_messages():
    from app.core.database import AsyncSessionLocal
    
    # Pick a random variation index to send to everyone (consistency across languages)
    variation_index = random.randint(0, 2)
    
    sent_count = 0
    skipped_count = 0
    failed_count = 0
    chunk_size = 500
    offset = 0
    
    while True:
        async with AsyncSessionLocal() as db:
            # Fetch users in batches to prevent Out-Of-Memory (OOM) errors at scale
            res = await db.execute(
                select(User.telegram_id, User.preferred_language)
                .where(User.telegram_id.isnot(None), User.is_blocked.is_(False), User.arena_notifications.is_(True))
                .order_by(User.id)
                .offset(offset)
                .limit(chunk_size)
            )
            users = res.all()
            
        if not users:
            break
            
        for tid, lang in users:
            if not tid or tid <= 0:
                continue
                
            lang = lang or "en"
            msgs = _get_lang_messages(lang)
            msg_text = msgs[variation_index]
            play_label, acad_label = BUTTON_LABELS.get(lang, BUTTON_LABELS["en"])
            
            play_url = f"{settings.WEBAPP_URL}/{lang}/home?startapp=mk_bot_play_sched"
            acad_url = f"{settings.WEBAPP_URL}/{lang}/academy/puzzle?mode=daily"
            keyboard = [
                [InlineKeyboardButton(play_label, web_app=WebAppInfo(url=play_url))],
                [InlineKeyboardButton(acad_label, web_app=WebAppInfo(url=acad_url))],
            ]
            reply_markup = InlineKeyboardMarkup(keyboard)
            
            try:
                from app.services.player_tracking import reserve_delivery
                async with AsyncSessionLocal() as receipt_db:
                    if not await reserve_delivery(receipt_db, f"marketing:{datetime.now(timezone.utc).date().isoformat()}", tid):
                        skipped_count += 1
                        continue
                await TelegramService.send_notification(
                    telegram_id=tid,
                    text=msg_text,
                    reply_markup=reply_markup
                )
                sent_count += 1
                await asyncio.sleep(0.05) # Rate limit protection (20 msgs/sec max)
            except Exception as exc:
                failed_count += 1
                if failed_count <= 5:
                    logger.warning(f"Marketing broadcast failed for {tid}: {type(exc).__name__}: {exc}")
                
        offset += chunk_size

    logger.info(
        f"Marketing broadcast complete: queued={sent_count}, skipped={skipped_count}, "
        f"failed={failed_count} (variation {variation_index})."
    )

async def start_marketing_loop():
    global _last_sent_date
    logger.info("Marketing scheduler loop started (Runs Mon/Wed/Fri at 15:00 UTC).")
    
    # Wait a bit after startup so we don't block other tasks
    await asyncio.sleep(45)

    outage_monitor = LoopOutageMonitor("Marketing scheduler loop", failures_before_alert=3, reminder_interval=10)
    while True:
        try:
            now = datetime.now(timezone.utc)
            current_day = now.weekday()
            current_hour = now.hour
            current_minute = now.minute
            current_date_str = now.strftime("%Y-%m-%d")
            
            # Check if it's the right day and time
            # Using current_minute >= SCHEDULED_MINUTE in case loop wakes up slightly late
            # but usually it's exact since we check every 60s. We just restrict it to the SCHEDULED_HOUR.
            if current_day in SCHEDULED_DAYS and current_hour == SCHEDULED_HOUR and current_minute >= SCHEDULED_MINUTE:
                # Make sure we only send once per day
                if _last_sent_date != current_date_str:
                    _last_sent_date = current_date_str
                    logger.info("Triggering scheduled marketing broadcast.")
                    await broadcast_marketing_messages()
            outage_monitor.record_success(logger)
        except Exception as e:
            outage_monitor.record_failure(logger, e)

        # Check every 60 seconds
        await asyncio.sleep(60)
