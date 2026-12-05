import React, { useMemo } from 'react';
import { BoardTile, Team } from '../types/game';
import { buildBoardGeometry, getFullRouteSvgPath } from '../utils/pathMath';

interface AdventureBoardProps {
  board: BoardTile[];
  teams: Team[];
  activeTeamIndex: number;
  highlightSpot?: number;
  previewMode?: boolean;
  cardsRemaining?: number;
}

// Cheerful hand-painted tabletop ribbon palette (inspired by classic winding board games!)
const RIBBON_PALETTE = [
  '#FBBF24', // Warm Marigold
  '#C084FC', // Storybook Lavender
  '#60A5FA', // Sky Cerulean
  '#FB7185', // Coral Rose
];

export const AdventureBoard: React.FC<AdventureBoardProps> = ({
  board,
  teams,
  activeTeamIndex,
  highlightSpot = -1,
  previewMode = false,
  cardsRemaining,
}) => {
  const halfWidth = board.length >= 50 ? 19 : board.length >= 40 ? 21 : 24;
  const fullRoutePath = useMemo(() => getFullRouteSvgPath(), []);
  const geometry = useMemo(
    () => buildBoardGeometry(board.length, halfWidth),
    [board.length, halfWidth]
  );

  const pawnsByTile = useMemo(() => {
    const map = new Map<number, Team[]>();
    teams.forEach((team) => {
      const list = map.get(team.position) ?? [];
      list.push(team);
      map.set(team.position, list);
    });
    return map;
  }, [teams]);

  const startGeom = geometry[0];
  const finishGeom = geometry[geometry.length - 1];

  return (
    <div className={`adventure-board-frame ${previewMode ? 'is-preview' : ''}`}>
      <img
        src={`${import.meta.env.BASE_URL}fluency-map.jpg`}
        alt=""
        className="adventure-map-bg"
        decoding="sync"
        loading="eager"
      />
      <svg
        className="adventure-svg"
        viewBox="0 0 1200 675"
        role="img"
        aria-label="Say What?! Voyage to Fluency Adventure Board"
      >
        <defs>
          <filter id="roadShadow" x="-8%" y="-8%" width="116%" height="116%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F2936" floodOpacity="0.34" />
          </filter>
          <filter id="pawnShadow" x="-30%" y="-20%" width="160%" height="160%">
            <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#111827" floodOpacity="0.48" />
          </filter>
          <filter id="glowGold" x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#FDE047" floodOpacity="0.95" />
          </filter>
          <linearGradient id="goldMedallion" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#EAB308" />
          </linearGradient>
        </defs>

        {/* Soft parchment border frame */}
        <rect
          x="8"
          y="8"
          width="1184"
          height="659"
          rx="18"
          fill="none"
          stroke="rgba(255, 253, 245, 0.55)"
          strokeWidth="4"
        />

        {/* Storybook Region Labels */}
        <g opacity="0.94" pointerEvents="none">
          <g transform="translate(220, 40)">
            <rect
              x="-82"
              y="-15"
              width="164"
              height="30"
              rx="15"
              fill="#FFFDF5"
              stroke="#1E293B"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="13.5"
              fill="#1E293B"
              letterSpacing="0.06em"
            >
              ⚓ PORT ZERO
            </text>
          </g>

          <g transform="translate(460, 640)">
            <rect
              x="-96"
              y="-14"
              width="192"
              height="28"
              rx="14"
              fill="rgba(255, 253, 245, 0.92)"
              stroke="#0E7490"
              strokeWidth="2.2"
            />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="12.5"
              fill="#0E7490"
              letterSpacing="0.07em"
            >
              🌊 SEA OF FLUENCY
            </text>
          </g>

          <g transform="translate(1025, 640)">
            <rect
              x="-108"
              y="-15"
              width="216"
              height="30"
              rx="15"
              fill="#FEF08A"
              stroke="#1E293B"
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="13.5"
              fill="#1E293B"
              letterSpacing="0.06em"
            >
              👑 FLUENCY ISLAND
            </text>
          </g>
        </g>

        {/* Tabletop Decorative Card Stack in Top-Right Sky Corner */}
        {!previewMode && (
          <g transform="translate(1068, 22)" filter="url(#pawnShadow)">
            <rect x="6" y="10" width="102" height="64" rx="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
            <rect x="3" y="5" width="102" height="64" rx="10" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.5" />
            <rect x="0" y="0" width="102" height="64" rx="10" fill="#FFFDF7" stroke="#1E293B" strokeWidth="2.5" />
            <rect x="8" y="8" width="86" height="48" rx="6" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.8" />
            <text
              x="51"
              y="30"
              textAnchor="middle"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="13"
              fill="#1E293B"
            >
              SAY WHAT?!
            </text>
            <text
              x="51"
              y="46"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="10.5"
              fill="#78350F"
            >
              {cardsRemaining !== undefined ? `${cardsRemaining} CARDS` : 'DECK'}
            </text>
          </g>
        )}

        {/* 1. Outer Dark Ink Road Outline */}
        <path
          d={fullRoutePath}
          fill="none"
          stroke="#1E293B"
          strokeWidth={halfWidth * 2 + 10}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#roadShadow)"
        />
        <path
          d={fullRoutePath}
          fill="none"
          stroke="#FFFDF7"
          strokeWidth={halfWidth * 2 + 3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 2. Colored Curved Stepping Segments */}
        {board.map((tile, idx) => {
          const geom = geometry[idx];
          if (!geom || tile.type === 'start' || tile.type === 'finish') return null;

          const isHighlight = idx === highlightSpot;
          const isBoost = tile.type === 'boost';
          const fill = isBoost ? '#2DD4BF' : RIBBON_PALETTE[tile.colorIndex % RIBBON_PALETTE.length];

          return (
            <g key={tile.index} filter={isHighlight ? 'url(#glowGold)' : undefined}>
              <path
                d={geom.ribbonPath}
                fill={fill}
                stroke={isHighlight ? '#FEF08A' : '#1E293B'}
                strokeWidth={isHighlight ? 4 : 1.9}
                strokeLinejoin="round"
              />

              {isBoost ? (
                <g transform={`translate(${geom.center.x}, ${geom.center.y})`}>
                  <g className="svg-boost-pulse">
                    <circle r={halfWidth - 2} fill="#FFFDF7" stroke="#0F766E" strokeWidth="2.6" />
                    <text
                      x="0"
                      y="1"
                      textAnchor="middle"
                      fontSize="15"
                      style={{ userSelect: 'none' }}
                    >
                      ⭐
                    </text>
                    <text
                      x="0"
                      y="13"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="800"
                      fontSize="10.5"
                      fill="#0F766E"
                    >
                      +2
                    </text>
                  </g>
                </g>
              ) : (
                <text
                  x={geom.center.x}
                  y={geom.center.y + 5.5}
                  textAnchor="middle"
                  fontFamily="Bricolage Grotesque, sans-serif"
                  fontWeight="800"
                  fontSize={board.length >= 50 ? '14.5' : '16.5'}
                  fill="#0F172A"
                  stroke="rgba(255,255,255,0.65)"
                  strokeWidth="2.5"
                  paintOrder="stroke"
                  style={{ userSelect: 'none' }}
                >
                  {tile.index}
                </text>
              )}
            </g>
          );
        })}

        {/* 3. START Medallion */}
        {startGeom && (
          <g transform={`translate(${startGeom.center.x}, ${startGeom.center.y})`} filter="url(#pawnShadow)">
            <circle r="38" fill="#1E293B" />
            <circle r="34" fill="url(#goldMedallion)" stroke="#FFFDF7" strokeWidth="3" />
            <text x="0" y="-5" textAnchor="middle" fontSize="19">
              🏁
            </text>
            <text
              x="0"
              y="14"
              textAnchor="middle"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="13"
              fill="#1E293B"
              letterSpacing="0.04em"
            >
              START
            </text>
          </g>
        )}

        {/* 4. FINISH Medallion */}
        {finishGeom && (
          <g
            transform={`translate(${finishGeom.center.x}, ${finishGeom.center.y})`}
            filter={highlightSpot === board.length - 1 ? 'url(#glowGold)' : 'url(#pawnShadow)'}
          >
            <circle r="44" fill="#1E293B" />
            <circle r="39" fill="url(#goldMedallion)" stroke="#FFFDF7" strokeWidth="3.2" />
            <text x="0" y="-6" textAnchor="middle" fontSize="22">
              🏆
            </text>
            <text
              x="0"
              y="15"
              textAnchor="middle"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="13"
              fill="#1E293B"
              letterSpacing="0.04em"
            >
              FINISH
            </text>
          </g>
        )}

        {/* 5. Glossy 3D Tabletop Pawns */}
        {teams.map((team, tIdx) => {
          const geom = geometry[team.position] ?? geometry[0];
          if (!geom) return null;

          const siblings = pawnsByTile.get(team.position) ?? [team];
          const slotIdx = siblings.findIndex((s) => s.id === team.id);
          const count = siblings.length;

          const offsetAngle = count > 1 ? (slotIdx / count) * Math.PI * 2 - Math.PI / 4 : 0;
          const offsetRadius = count > 1 ? 23 : 0;
          const px = geom.center.x + Math.cos(offsetAngle) * offsetRadius;
          const py = geom.center.y + Math.sin(offsetAngle) * offsetRadius - 12;

          const isActive = tIdx === activeTeamIndex;

          return (
            <g
              key={team.id}
              className={`svg-pawn-group ${isActive ? 'is-active' : ''}`}
              style={{
                transform: `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`,
              }}
              filter="url(#pawnShadow)"
            >
              <g className={isActive ? 'svg-pawn-bob' : undefined}>
                {isActive && (
                  <ellipse
                    cx="0"
                    cy="20"
                    rx="23"
                    ry="10"
                    fill="none"
                    stroke="#FEF08A"
                    strokeWidth="4"
                  />
                )}
                <ellipse cx="0" cy="18" rx="16.5" ry="7.5" fill="#1E293B" />
                <path
                  d="M -14 17 C -12.5 -2, -7 -10, 0 -13 C 7 -10, 12.5 -2, 14 17 Z"
                  fill={team.color}
                  stroke="#1E293B"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M -6 11 C -6 2, -2.8 -5, -1.2 -7.5"
                  fill="none"
                  stroke="rgba(255,255,255,0.58)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle
                  cx="0"
                  cy="-20"
                  r="14.5"
                  fill={team.color}
                  stroke="#1E293B"
                  strokeWidth="2.8"
                />
                <text x="0" y="-14" textAnchor="middle" fontSize="16.5" style={{ userSelect: 'none' }}>
                  {team.pawn}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
