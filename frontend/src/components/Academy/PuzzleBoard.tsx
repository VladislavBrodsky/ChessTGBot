'use client';

import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { FaLightbulb, FaUndo, FaFlag } from "react-icons/fa";
import { sanitizeRichContent } from "@/lib/sanitizeRichContent";
import { useTelemetry } from "@/hooks/useTelemetry";
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { telegramHaptic } from '@/lib/telegram';

const ChessBoardComponent = dynamic(() => import('@/components/game/ChessBoard'), { ssr: false });

interface PuzzleBoardProps {
  initialFen: string;
  solution?: string[]; // Optional - used for client-validated lesson mode
  puzzleId?: number;    // Optional - used for server-validated puzzle mode
  verifyUrl?: string;   // Optional - overrides server verify endpoint (e.g. daily challenge)
  hintUrl?: string;     // Optional - overrides server hint endpoint (e.g. daily challenge)
  totalMoves?: number;  // Optional - player moves count for multi-move progress indicator
  onSolve: (data?: any) => void;
  onFail: () => void;
  orientation?: 'white' | 'black';
  hintsEnabled?: boolean;
  hintText?: string;
  successExplanation?: string;
  arrows?: string[][];
  highlightSquares?: string[];
}

export default function PuzzleBoard({ 
  initialFen, 
  solution, 
  puzzleId, 
  verifyUrl,
  hintUrl,
  totalMoves,
  onSolve, 
  onFail, 
  orientation = 'white', 
  hintsEnabled = false,
  hintText,
  successExplanation,
  arrows,
  highlightSquares
}: PuzzleBoardProps) {
  const t = useTranslations('Academy');
  const [game, setGame] = useState(new Chess(initialFen, { skipValidation: true }));
  const [moveIndex, setMoveIndex] = useState(0);
  const [priorMoves, setPriorMoves] = useState<string[]>([]);
  const [replying, setReplying] = useState(false);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [hintMove, setHintMove] = useState<{from: string, to: string} | null>(null);
  const [showHintText, setShowHintText] = useState(false);
  const [dynamicHintText, setDynamicHintText] = useState(hintText || "");
  const [dynamicSuccessExplanation, setDynamicSuccessExplanation] = useState(successExplanation || "");
  const [shake, setShake] = useState(false);
  const { trackEvent } = useTelemetry();
  const safeSuccessExplanation = useMemo(
    () => sanitizeRichContent(dynamicSuccessExplanation),
    [dynamicSuccessExplanation]
  );

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  function safeGameMutate(modify: (g: Chess) => void) {
    setGame((g) => {
      const update = new Chess(g.fen(), { skipValidation: true });
      // chess.move() THROWS on an illegal move. A throw here happens inside a
      // React state updater, so it escapes to the page error boundary and
      // kills the whole puzzle page. It can legitimately happen: the position
      // may have changed between validating a move and replaying it here
      // (reset/give-up/second move racing the async server verify).
      try {
        modify(update);
      } catch (e) {
        console.warn('PuzzleBoard: safeGameMutate move failed', e);
        return g;
      }
      return update;
    });
  }

  async function onMove(moveData: { from: string; to: string; promotion?: string }) {
    if (status !== 'playing' || replying) return false;
    setHintMove(null);
    setShowHintText(false);

    const move = {
      from: moveData.from,
      to: moveData.to,
      promotion: moveData.promotion || 'q',
    };

    let moveResult = null;
    try {
      const tempGame = new Chess(game.fen(), { skipValidation: true });
      moveResult = tempGame.move(move);
    } catch {
      triggerShake();
      return false;
    }

    if (!moveResult) {
      triggerShake();
      return false;
    }

    // Convert move to UCI for comparison
    const uciMove = moveResult.from + moveResult.to + (moveResult.promotion && moveResult.promotion !== 'q' ? moveResult.promotion : '');

    // 1. Client-validated Mode (Lessons)
    if (solution && solution.length > 0) {
      const expectedMove = solution[moveIndex];
      const isCorrect = uciMove === expectedMove || (moveResult.from + moveResult.to) === expectedMove;

      if (isCorrect) {
        safeGameMutate((g) => {
          g.move(move);
        });

        const nextIndex = moveIndex + 1;
        setMoveIndex(nextIndex);

        if (nextIndex >= solution.length) {
          setStatus('correct');
          trackEvent('puzzle_solved', { puzzle_id: 'lesson_puzzle' });
          onSolve();
        } else {
          setTimeout(() => {
            playOpponentMove(nextIndex);
          }, 500);
        }
        return true;
      } else {
        setStatus('wrong');
        trackEvent('puzzle_failed', { puzzle_id: 'lesson_puzzle' });
        onFail();
        setTimeout(() => setStatus('playing'), 1000); // Reset status to allow retry
        return false;
      }
    }

    // 2. Server-validated Mode (Puzzles & Daily Challenge)
    if (puzzleId !== undefined || verifyUrl) {
      const targetVerifyUrl = verifyUrl || `/api/v1/gamification/academy/puzzles/${puzzleId}/verify`;
      try {
        const { apiFetch } = await import("@/lib/api");
        const res = await apiFetch(targetVerifyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            move: uciMove,
            move_index: moveIndex,
            prior_moves: priorMoves,
          })
        });
        if (res.ok) {
          const data = await res.json();
          safeGameMutate((g) => {
            g.move(move);
          });
          if (data && data.status === 'continue' && typeof data.reply_move === 'string') {
            const replyUci = data.reply_move.trim().toLowerCase();
            const rFrom = replyUci.substring(0, 2);
            const rTo = replyUci.substring(2, 4);
            const rPromo = replyUci.length > 4 ? replyUci.substring(4, 5) : undefined;
            const nextIdx = typeof data.next_move_index === 'number' ? data.next_move_index : moveIndex + 2;
            const nextPrior = [...priorMoves, uciMove, replyUci];
            setReplying(true);
            telegramHaptic('light');
            setTimeout(() => {
              safeGameMutate((g) => {
                g.move({ from: rFrom, to: rTo, promotion: rPromo });
              });
              setPriorMoves(nextPrior);
              setMoveIndex(nextIdx);
              setReplying(false);
            }, 420);
            return true;
          }
          if (data && data.explanation) {
            setDynamicSuccessExplanation(data.explanation);
          }
          setStatus('correct');
          trackEvent('puzzle_solved', { puzzle_id: verifyUrl ? 'daily_challenge' : puzzleId });
          onSolve(data);
          return true;
        } else {
          setStatus('wrong');
          trackEvent('puzzle_failed', { puzzle_id: verifyUrl ? 'daily_challenge' : puzzleId });
          onFail();
          setTimeout(() => setStatus('playing'), 1000);
          return false;
        }
      } catch (e) {
        console.error(e);
        setStatus('wrong');
        trackEvent('puzzle_failed', { puzzle_id: verifyUrl ? 'daily_challenge' : puzzleId, error: true });
        onFail();
        setTimeout(() => setStatus('playing'), 1000);
        return false;
      }
    }

    return false;
  }

  function playOpponentMove(currentIndex: number) {
    if (!solution || currentIndex >= solution.length) return;

    const uci = solution[currentIndex];
    const from = uci.substring(0, 2);
    const to = uci.substring(2, 4);
    const promotion = uci.length > 4 ? uci.substring(4, 5) : undefined;

    safeGameMutate((g) => {
      g.move({ from, to, promotion });
    });

    setMoveIndex(currentIndex + 1);
  }

  function reset() {
    setGame(new Chess(initialFen, { skipValidation: true }));
    setMoveIndex(0);
    setPriorMoves([]);
    setReplying(false);
    setStatus('playing');
    setHintMove(null);
    setShowHintText(false);
  }

  const handleHint = async () => {
    if (!hintsEnabled || status !== 'playing') return;

    // Client hint
    if (solution && solution.length > 0) {
      const expectedMove = solution[moveIndex];
      if (expectedMove && expectedMove.length >= 2) {
        setHintMove({
          from: expectedMove.substring(0, 2),
          to: expectedMove.substring(2, 4)
        });
        setShowHintText(true);
        trackEvent('puzzle_hint_used', { puzzle_id: 'lesson_puzzle' });
      }
      return;
    }

    // Server hint
    if (puzzleId !== undefined || hintUrl) {
      const targetHintBase = hintUrl || `/api/v1/gamification/academy/puzzles/${puzzleId}/hint`;
      const sep = targetHintBase.includes('?') ? '&' : '?';
      try {
        const { apiFetch } = await import("@/lib/api");
        const res = await apiFetch(`${targetHintBase}${sep}move_index=${moveIndex}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.from) {
            setHintMove({
              from: data.from,
              to: data.from
            });
            if (data.hint_text) {
              setDynamicHintText(data.hint_text);
            }
            setShowHintText(true);
            trackEvent('puzzle_hint_used', { puzzle_id: hintUrl ? 'daily_challenge' : puzzleId });
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleGiveUp = () => {
    if (status !== 'playing' || !solution || solution.length === 0) return;
    
    trackEvent('puzzle_gave_up', { puzzle_id: puzzleId || 'lesson_puzzle' });
    
    // Auto-play the solution
    let currentIndex = moveIndex;
    const playNextMove = () => {
      if (currentIndex >= solution.length) {
        setStatus('wrong'); // Mark as wrong since they gave up, but they can see it
        onFail();
        return;
      }
      const uci = solution[currentIndex];
      const from = uci.substring(0, 2);
      const to = uci.substring(2, 4);
      const promotion = uci.length > 4 ? uci.substring(4, 5) : undefined;
      
      safeGameMutate((g) => {
        g.move({ from, to, promotion });
      });
      currentIndex++;
      setMoveIndex(currentIndex);
      setTimeout(playNextMove, 800);
    };
    
    playNextMove();
  };

  const customSquareStyles: { [square: string]: any } = {};
  if (highlightSquares) {
    highlightSquares.forEach(sq => {
      customSquareStyles[sq] = { backgroundColor: 'rgba(255, 215, 0, 0.3)' }; // Subtle gold highlight for instructional squares
    });
  }
  
  if (hintMove) {
    customSquareStyles[hintMove.from] = { backgroundColor: 'rgba(16, 185, 129, 0.4)' };
    customSquareStyles[hintMove.to] = { backgroundColor: 'rgba(16, 185, 129, 0.7)' };
  }

  let finalArrows = arrows || [];
  if (hintMove) {
    // If a hint is active, also draw an arrow for the hint move
    finalArrows = [...finalArrows, [hintMove.from, hintMove.to]];
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {(totalMoves ?? 1) > 1 && status === 'playing' && (
        <div
          className="px-3 py-1 rounded-full border border-brand-border bg-brand-elevated text-caption font-semibold text-brand-muted"
          role="status"
          aria-live="polite"
        >
          {replying
            ? t('opponent_replying')
            : t('multi_move_progress', {
                current: Math.min(Math.floor(moveIndex / 2) + 1, totalMoves ?? 1),
                total: totalMoves ?? 1,
              })}
        </div>
      )}
      <motion.div 
        animate={shake ? { x: [-10, 10, -10, 10, 0] } : {}}
        transition={{ duration: 0.4 }}
        className={`w-full max-w-[400px] aspect-square relative p-1 rounded-3xl transition-all duration-300 ${status === 'correct' ? 'bg-green-500/50 shadow-[0_0_30px_rgba(34,197,94,0.3)]' : status === 'wrong' ? 'bg-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.3)]' : ''}`}
      >
        <ChessBoardComponent
          fen={game.fen()}
          onMove={onMove}
          orientation={orientation}
          customSquareStyles={customSquareStyles}
          customArrows={finalArrows.length > 0 ? finalArrows : undefined}
          customDarkSquareStyle={{ backgroundColor: '#2e3a4e' }}
          customLightSquareStyle={{ backgroundColor: '#cbd5e1' }}
        />
        {shake && (
          <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
            <div className="bg-red-500 text-white font-semibold normal-case text-sm px-4 py-2 rounded-xl shadow-lg border border-red-400">
              {t('illegal_move')}
            </div>
          </div>
        )}
      </motion.div>

      <div className="flex flex-col items-center">
        <div className="flex gap-4">
          <Button variant="secondary" aria-label={t('reset_puzzle')} onClick={reset}>
            <FaUndo />
          </Button>
          <Button variant="secondary" aria-label={t('show_hint')}
            onClick={handleHint} 
            disabled={!hintsEnabled || status !== 'playing'}
            className={`ui-tap-target p-4 rounded-xl transition-all ${
              hintsEnabled && status === 'playing'
                ? 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.15)] cursor-pointer' 
                : 'bg-brand-primary/5 text-brand-muted cursor-not-allowed'
            }`}
            title={t('show_hint')}
          >
            <FaLightbulb />
          </Button>
          
          {solution && solution.length > 0 && (
            <Button variant="secondary" aria-label={t('show_solution')}
              onClick={handleGiveUp} 
              disabled={status !== 'playing'}
              className="ui-tap-target p-4 rounded-xl transition-all bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 cursor-pointer shadow-[0_0_15px_rgba(243,24,24,0.1)]"
              title={t('show_solution')}
            >
              <FaFlag />
            </Button>
          )}
        </div>
        {hintsEnabled && !showHintText && status === 'playing' && (
          <span className="text-caption font-bold text-brand-muted normal-case tracking-normal mt-2">
            {t('hints_available')}
          </span>
        )}
      </div>

      <AnimatePresence>
        {showHintText && dynamicHintText && status === 'playing' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full text-center px-4 -mt-2"
          >
            <div className="text-sm font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 inline-block">
              <span className="font-bold normal-case tracking-normal block mb-1">{t('coach_hint')}</span>
              {dynamicHintText}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {status === 'correct' && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="text-center flex flex-col items-center gap-3 w-full"
        >
          <div className="flex items-center gap-2 bg-green-500/10 text-green-400 px-4 py-1.5 rounded-full border border-green-500/20">
            <FaFlag className="text-sm" />
            <p className="text-sm font-semibold normal-case tracking-normal">{t('solved')}</p>
          </div>
          {!puzzleId && (dynamicSuccessExplanation ? (
            <div className="text-sm font-medium text-brand-muted bg-brand-surface border border-brand-border-opacity-10 rounded-2xl p-4 shadow-xl max-w-full text-start leading-relaxed">
              <span className="text-caption font-semibold normal-case text-green-400 mb-2 block tracking-normal">{t('explanation')}</span>
              <div dangerouslySetInnerHTML={{ __html: safeSuccessExplanation }} />
            </div>
          ) : (
            <p className="text-sm text-brand-muted">{t('spotted_pattern')}</p>
          ))}
        </motion.div>
      )}
    </div>
  );
}
