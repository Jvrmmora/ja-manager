import React, { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import PageLoader from './PageLoader';
import FullscreenLeaderboard from './FullscreenLeaderboard';
import SeasonStatsBar from './SeasonStatsBar';
import LeaderboardSection from './LeaderboardSection';
import ShareLinkButton from './ShareLinkButton';
import { buildRankingShareUrl, rankingShareMessage } from '../utils/shareUrls';
import { SeasonProvider, useSeason } from '../context/SeasonContext';
import { pointsService } from '../services/pointsService';
import { seasonService } from '../services/seasonService';
import {
  launchImmersive,
  type PremiacionLaunch,
} from '../features/premiacion/launch';
import { getViewableSeasons, pickDefaultSeason } from '../utils/seasons';
import type { ILeaderboardEntry, ISeason } from '../types';

const PremiacionOverlay = lazy(() => import('./premiacion/PremiacionOverlay'));

interface RankingModalProps {
  onClose: () => void;
}

// Modal de ranking: el mismo para el joven y para el admin. Abre la temporada
// activa (o la última cerrada) y permite consultar las anteriores.
const RankingContent: React.FC<RankingModalProps> = ({ onClose }) => {
  const { setActiveSeason } = useSeason();
  const [seasons, setSeasons] = useState<ISeason[]>([]);
  const [season, setSeason] = useState<ISeason | null>(null);
  const [loadingSeasons, setLoadingSeasons] = useState(true);
  const [seasonsError, setSeasonsError] = useState(false);
  // Ranking sin filtros: contador de participantes y modo proyector
  const [leaderboard, setLeaderboard] = useState<ILeaderboardEntry[]>([]);
  const [premiere, setPremiere] = useState<PremiacionLaunch | null>(null);

  const finished = season?.status === 'COMPLETED';
  const isDefault = !!season && season.id === pickDefaultSeason(seasons)?.id;
  const shareUrl = buildRankingShareUrl();

  useEffect(() => {
    seasonService
      .getAll()
      .then(all => {
        setSeasons(getViewableSeasons(all));
        setSeason(pickDefaultSeason(all));
      })
      .catch(error => {
        console.error('Error cargando temporadas:', error);
        setSeasonsError(true);
      })
      .finally(() => setLoadingSeasons(false));
  }, []);

  useEffect(() => {
    setActiveSeason(season);
    if (!season) return;
    let cancelled = false;
    const load = () =>
      pointsService
        .getLeaderboard({ seasonId: season.id })
        .then(data => {
          if (!cancelled) setLeaderboard(data);
        })
        .catch(error => console.error('Error cargando el ranking:', error));
    setLeaderboard([]);
    load();
    window.addEventListener('points:updated', load);
    return () => {
      cancelled = true;
      window.removeEventListener('points:updated', load);
    };
  }, [season, setActiveSeason]);

  return (
  <>
  <div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0C0609]/80 backdrop-blur-sm sm:p-4"
    onClick={onClose}
  >
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
      className="dark relative h-[94dvh] sm:h-auto sm:max-h-[90dvh] w-full max-w-6xl overflow-y-auto rounded-t-[28px] sm:rounded-[32px] border border-white/10 bg-ink-950 text-white shadow-[0_60px_120px_-40px_rgba(0,0,0,0.8)]"
      onClick={e => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="Ranking de la Temporada"
    >
      <div className="pointer-events-none absolute left-1/2 top-64 h-[420px] w-[640px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(249,162,59,.22)_0%,rgba(20,11,16,0)_65%)]" />
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-ink-950/90 px-5 sm:px-8 py-4 backdrop-blur-md">
        <div className="flex items-center gap-3.5">
          <span className="bg-gold hidden sm:flex h-11 w-11 items-center justify-center rounded-2xl text-ink-950">
            <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            </svg>
          </span>
          <span className="flex flex-col">
            <h2 className="m-0 font-display text-2xl sm:text-[28px] font-semibold uppercase leading-none">
              Ranking de la Temporada
            </h2>
            {season && (
              <span className="mt-1 text-[13px] text-white/55">
                {season.name}
                {finished && ' · Finalizada'}
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* El enlace público siempre abre la temporada por defecto */}
          {isDefault && (
            <ShareLinkButton
              url={shareUrl}
              message={rankingShareMessage(shareUrl, season.name, finished)}
              title="Ranking de la temporada — Jóvenes Modelia"
            />
          )}
          <FullscreenLeaderboard leaderboard={leaderboard} />
          <button
            aria-label="Cerrar ranking"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white hover:border-white/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber transition-colors"
          >
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative p-4 sm:p-8">
        {loadingSeasons ? (
          <PageLoader />
        ) : !season ? (
          <p className="m-0 py-12 text-center text-white/55">
            {seasonsError
              ? 'No se pudieron cargar las temporadas'
              : 'Todavía no hay temporadas para mostrar'}
          </p>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <select
                value={season.id}
                onChange={e =>
                  setSeason(seasons.find(s => s.id === e.target.value) ?? season)
                }
                className="h-11 max-w-full rounded-xl border border-white/15 bg-ink-900 px-3 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber"
                aria-label="Temporada"
              >
                {seasons.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.status === 'ACTIVE' ? '(Activa)' : '(Finalizada)'}
                  </option>
                ))}
              </select>
              {finished && (
                <button
                  type="button"
                  onClick={() => setPremiere(launchImmersive())}
                  className="btn-fire h-11 px-6 text-sm"
                >
                  Ver premiación
                </button>
              )}
            </div>
            <SeasonStatsBar activeParticipants={leaderboard.length} />
            <LeaderboardSection
              key={season.id}
              seasonId={season.id}
              finished={finished}
            />
          </>
        )}
      </div>
    </motion.div>
  </div>
  {/* Fuera del fondo del modal: sus clics no deben cerrarlo */}
  {premiere && season && (
    <Suspense fallback={<PageLoader />}>
      <PremiacionOverlay
        seasonId={season.id}
        launch={premiere}
        onClose={() => setPremiere(null)}
      />
    </Suspense>
  )}
  </>
  );
};

// Contexto propio: la temporada consultada no cambia la del resto del panel
const RankingModal: React.FC<RankingModalProps> = props => (
  <SeasonProvider>
    <RankingContent {...props} />
  </SeasonProvider>
);

export default RankingModal;
