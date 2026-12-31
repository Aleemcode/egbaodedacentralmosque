import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import campaignData from './data/campaign-data.json';
import { ensureOutfitFontsLoaded } from './loadFonts';

export interface MosqueTourProps {
  orientation: 'landscape' | 'vertical';
}

const NAVY = '#0F1D2B';
const BLUE = '#3A7BB9';
const SAND = '#EDB893';
const IVORY = '#FAF9F5';

const fmtNaira = (n: number) => '₦' + n.toLocaleString('en-NG');

const FONT_STACK = "'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const TopBrandBadge: React.FC<{ orientation: 'landscape' | 'vertical'; stepLabel: string }> = ({
  orientation,
  stepLabel,
}) => {
  const isVert = orientation === 'vertical';
  return (
    <div
      style={{
        position: 'absolute',
        top: isVert ? 56 : 42,
        left: isVert ? 48 : 56,
        right: isVert ? 48 : 56,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 20,
      }}
    >
      <div
        style={{
          background: 'rgba(15, 29, 43, 0.86)',
          border: '1.5px solid rgba(237, 184, 147, 0.45)',
          borderRadius: 14,
          padding: isVert ? '12px 18px' : '10px 16px',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Img
          src={staticFile('logo/logo-horizontal-inverse.svg')}
          style={{ height: isVert ? 54 : 46, width: 'auto' }}
        />
      </div>

      <div
        style={{
          background: 'rgba(15, 29, 43, 0.88)',
          border: '1.5px solid rgba(237, 184, 147, 0.5)',
          borderRadius: 999,
          padding: isVert ? '12px 22px' : '10px 20px',
          color: SAND,
          fontFamily: FONT_STACK,
          fontSize: isVert ? 20 : 18,
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
      >
        {stepLabel}
      </div>
    </div>
  );
};

interface RenderSceneProps {
  orientation: 'landscape' | 'vertical';
  image: string;
  stepLabel: string;
  kicker: string;
  title: string;
  subtitle: string;
  badge?: string;
  scaleFrom?: number;
  scaleTo?: number;
  panXFrom?: number;
  panXTo?: number;
  panYFrom?: number;
  panYTo?: number;
}

const RenderScene: React.FC<RenderSceneProps> = ({
  orientation,
  image,
  stepLabel,
  kicker,
  title,
  subtitle,
  badge,
  scaleFrom = 1.0,
  scaleTo = 1.1,
  panXFrom = 0,
  panXTo = 0,
  panYFrom = 0,
  panYTo = 0,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const isVert = orientation === 'vertical';

  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const scale = interpolate(progress, [0, 1], [scaleFrom, scaleTo]);
  const tx = interpolate(progress, [0, 1], [panXFrom, panXTo]);
  const ty = interpolate(progress, [0, 1], [panYFrom, panYTo]);

  const cardEnter = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  const cardY = interpolate(cardEnter, [0, 1], [48, 0]);
  const cardOpacity = interpolate(cardEnter, [0, 1], [0, 1]);

  return (
    <AbsoluteFill style={{ backgroundColor: NAVY, overflow: 'hidden', fontFamily: FONT_STACK }}>
      <Img
        src={staticFile(image)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale}) translate(${tx}%, ${ty}%)`,
        }}
      />

      {/* Gradient Scrim */}
      <AbsoluteFill
        style={{
          background: isVert
            ? 'linear-gradient(180deg, rgba(15,29,43,0.45) 0%, rgba(15,29,43,0.08) 38%, rgba(15,29,43,0.92) 86%, rgba(15,29,43,0.98) 100%)'
            : 'linear-gradient(180deg, rgba(15,29,43,0.38) 0%, rgba(15,29,43,0.05) 45%, rgba(15,29,43,0.92) 88%, rgba(15,29,43,0.98) 100%)',
        }}
      />

      <TopBrandBadge orientation={orientation} stepLabel={stepLabel} />

      {/* Lower-Third Narrative Card */}
      <div
        style={{
          position: 'absolute',
          left: isVert ? 48 : 56,
          right: isVert ? 48 : 56,
          bottom: isVert ? 80 : 52,
          opacity: cardOpacity,
          transform: `translateY(${cardY}px)`,
        }}
      >
        <div
          style={{
            background: 'rgba(15, 29, 43, 0.88)',
            borderLeft: `6px solid ${SAND}`,
            borderRadius: 18,
            padding: isVert ? '30px 32px' : '24px 32px',
            maxWidth: isVert ? '100%' : 1180,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span
              style={{
                color: SAND,
                fontSize: isVert ? 20 : 17,
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              {kicker}
            </span>
            {badge && (
              <span
                style={{
                  background: BLUE,
                  color: '#FFFFFF',
                  fontSize: isVert ? 16 : 14,
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: 999,
                }}
              >
                {badge}
              </span>
            )}
          </div>
          <div
            style={{
              color: IVORY,
              fontSize: isVert ? 46 : 44,
              fontWeight: 800,
              lineHeight: 1.12,
              marginTop: 8,
              letterSpacing: '-0.02em',
            }}
          >
            {title}
          </div>
          <div
            style={{
              color: '#CBD5E1',
              fontSize: isVert ? 24 : 21,
              fontWeight: 500,
              lineHeight: 1.4,
              marginTop: 10,
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SplitShowcaseScene: React.FC<{ orientation: 'landscape' | 'vertical' }> = ({
  orientation,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const isVert = orientation === 'vertical';

  // Smooth transition halfway through from Washing Centre (02) -> Waqf Shops (03)
  const splitPoint = Math.floor(durationInFrames / 2);
  const cross = interpolate(frame, [splitPoint - 12, splitPoint + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const zoom1 = interpolate(frame, [0, durationInFrames], [1.02, 1.1]);
  const zoom2 = interpolate(frame, [0, durationInFrames], [1.0, 1.1]);
  const showingShops = frame >= splitPoint;

  return (
    <AbsoluteFill style={{ backgroundColor: NAVY, overflow: 'hidden', fontFamily: FONT_STACK }}>
      <Img
        src={staticFile('renders/02-washing-centre-courtyard.webp')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom1})`,
          opacity: 1 - cross,
        }}
      />
      <Img
        src={staticFile('renders/03-commercial-shops-waqf.webp')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom2})`,
          opacity: cross,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(15,29,43,0.42) 0%, rgba(15,29,43,0.08) 42%, rgba(15,29,43,0.94) 88%, rgba(15,29,43,0.98) 100%)',
        }}
      />

      <TopBrandBadge
        orientation={orientation}
        stepLabel={showingShops ? 'Waqf Sustainability' : 'Community Care'}
      />

      <div
        style={{
          position: 'absolute',
          left: isVert ? 48 : 56,
          right: isVert ? 48 : 56,
          bottom: isVert ? 80 : 52,
        }}
      >
        <div
          style={{
            background: 'rgba(15, 29, 43, 0.90)',
            borderLeft: `6px solid ${SAND}`,
            borderRadius: 18,
            padding: isVert ? '30px 32px' : '24px 32px',
            maxWidth: isVert ? '100%' : 1220,
          }}
        >
          <div
            style={{
              color: SAND,
              fontSize: isVert ? 20 : 17,
              fontWeight: 800,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
            }}
          >
            {showingShops
              ? 'Built-In Endowment · 5 Waqf Retail Units'
              : 'Dignified Community Facilities'}
          </div>
          <div
            style={{
              color: IVORY,
              fontSize: isVert ? 46 : 44,
              fontWeight: 800,
              lineHeight: 1.12,
              marginTop: 8,
            }}
          >
            {showingShops
              ? 'Five Commercial Waqf Shops for Permanent Upkeep'
              : 'Multipurpose Hall & Spiritual Washing Centre'}
          </div>
          <div
            style={{
              color: '#CBD5E1',
              fontSize: isVert ? 24 : 21,
              fontWeight: 500,
              lineHeight: 1.4,
              marginTop: 10,
            }}
          >
            {showingShops
              ? 'Generating steady rental income so the mosque funds its own electricity, water, and maintenance.'
              : 'Dedicated Janazah washing facility alongside a hall for Islamic lectures, Nikah, and youth programs.'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const IntroScene: React.FC<{ orientation: 'landscape' | 'vertical' }> = ({ orientation }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVert = orientation === 'vertical';

  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 105 } });
  const scale = interpolate(pop, [0, 1], [0.92, 1]);
  const opacity = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: NAVY,
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: FONT_STACK,
        padding: isVert ? 64 : 80,
      }}
    >
      {/* Faint background hero render */}
      <Img
        src={staticFile('renders/04-main-mosque-hero-perspective.webp')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.18,
          transform: `scale(${interpolate(frame, [0, 135], [1.04, 1.12])})`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(15,29,43,0.68) 0%, rgba(15,29,43,0.96) 80%)',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity,
          transform: `scale(${scale})`,
          maxWidth: isVert ? 920 : 1200,
        }}
      >
        <Img
          src={staticFile('logo/logo-vertical-inverse.svg')}
          style={{
            height: isVert ? 270 : 220,
            width: 'auto',
            marginBottom: isVert ? 44 : 30,
          }}
        />
        <div
          style={{
            background: SAND,
            color: NAVY,
            fontSize: isVert ? 22 : 19,
            fontWeight: 800,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            padding: '10px 24px',
            borderRadius: 999,
            marginBottom: 24,
          }}
        >
          ₦500,000,000 Mosque Complex Appeal
        </div>
        <div
          style={{
            color: IVORY,
            fontSize: isVert ? 66 : 62,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.02em',
          }}
        >
          Build a House of Allah.{' '}
          <span style={{ color: SAND }}>Leave an Eternal Legacy.</span>
        </div>
        <div
          style={{
            color: '#CBD5E1',
            fontSize: isVert ? 28 : 24,
            fontWeight: 500,
            marginTop: 22,
          }}
        >
          {campaignData.location}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ClosingCtaScene: React.FC<{ orientation: 'landscape' | 'vertical' }> = ({ orientation }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVert = orientation === 'vertical';

  const target = campaignData.campaignTarget;
  const received = campaignData.amountReceived;
  const shortfall = Math.max(0, target - received);
  const pct = ((received / target) * 100).toFixed(1);
  const visualBarPct = Math.max(3, (received / target) * 100);

  const ngn = campaignData.bankAccounts.find((b) => b.currency === 'NGN')!;

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });
  const barAnim = interpolate(frame, [12, 48], [0, visualBarPct], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: NAVY,
        fontFamily: FONT_STACK,
        color: IVORY,
        padding: isVert ? '72px 52px' : '52px 76px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          flexDirection: isVert ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isVert ? 'flex-start' : 'center',
          gap: 18,
          borderBottom: `3px solid ${SAND}`,
          paddingBottom: 22,
          opacity: enter,
        }}
      >
        <Img
          src={staticFile('logo/logo-horizontal-inverse.svg')}
          style={{ height: isVert ? 78 : 74, width: 'auto' }}
        />
        <div style={{ textAlign: isVert ? 'left' : 'right' }}>
          <div
            style={{
              color: SAND,
              fontSize: isVert ? 20 : 17,
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            Every Block &amp; Naira Builds Your Jannah
          </div>
          <div style={{ color: '#CBD5E1', fontSize: isVert ? 22 : 19, marginTop: 4 }}>
            Sponsor from ₦1,000 (1 Block) · ₦13,200 (1 Bag of Cement)
          </div>
        </div>
      </div>

      {/* Funding Tracker Row */}
      <div
        style={{
          background: IVORY,
          color: NAVY,
          borderRadius: 22,
          padding: isVert ? '30px 28px' : '26px 34px',
          transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <span
            style={{
              fontSize: isVert ? 22 : 19,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: BLUE,
            }}
          >
            Live Fundraising Status ({pct}% Raised)
          </span>
          <span style={{ fontSize: isVert ? 20 : 17, fontWeight: 700, color: '#4D7398' }}>
            Updated {campaignData.lastUpdated}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isVert ? '1fr' : 'repeat(3, 1fr)',
            gap: isVert ? 14 : 20,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <div style={{ background: NAVY, color: '#FFFFFF', borderRadius: 14, padding: '18px 22px' }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: SAND, textTransform: 'uppercase' }}>
              Committee Target
            </div>
            <div style={{ fontSize: isVert ? 44 : 38, fontWeight: 800, marginTop: 4 }}>
              {fmtNaira(target)}
            </div>
          </div>
          <div
            style={{
              background: '#FFFFFF',
              border: '2px solid #D9E4EE',
              borderRadius: 14,
              padding: '18px 22px',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: '#4D7398', textTransform: 'uppercase' }}>
              Amount Received
            </div>
            <div style={{ fontSize: isVert ? 44 : 38, fontWeight: 800, color: BLUE, marginTop: 4 }}>
              {fmtNaira(received)}
            </div>
          </div>
          <div
            style={{
              background: '#FDF5EF',
              border: `2px solid ${SAND}`,
              borderRadius: 14,
              padding: '18px 22px',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: '#8A4F28', textTransform: 'uppercase' }}>
              Shortfall Needed
            </div>
            <div
              style={{ fontSize: isVert ? 44 : 38, fontWeight: 800, color: '#8A4F28', marginTop: 4 }}
            >
              {fmtNaira(shortfall)}
            </div>
          </div>
        </div>

        <div
          style={{
            height: 18,
            background: '#E2E8F0',
            borderRadius: 999,
            overflow: 'hidden',
            marginTop: 18,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${barAnim}%`,
              background: `linear-gradient(90deg, ${BLUE} 0%, ${SAND} 100%)`,
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      {/* Zenith Bank Accounts + QR Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isVert ? '1fr' : '1fr 270px',
          gap: 24,
          alignItems: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <div
          style={{
            background: 'rgba(58, 123, 185, 0.16)',
            border: `2px solid rgba(237, 184, 147, 0.5)`,
            borderRadius: 20,
            padding: isVert ? '26px 28px' : '24px 30px',
          }}
        >
          <div
            style={{
              color: SAND,
              fontSize: isVert ? 19 : 17,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            {ngn.bank} — Official Project Account
          </div>
          <div style={{ fontSize: isVert ? 26 : 24, fontWeight: 700, margin: '6px 0 16px 0' }}>
            {ngn.accountName}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVert ? '1fr' : '1fr 1fr',
              gap: 16,
            }}
          >
            <div style={{ background: NAVY, borderRadius: 14, padding: '16px 20px' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: SAND }}>NAIRA (NGN)</div>
              <div style={{ fontSize: isVert ? 42 : 40, fontWeight: 800, letterSpacing: '0.04em' }}>
                {ngn.accountNumber}
              </div>
              <div style={{ fontSize: isVert ? 20 : 17, fontWeight: 600 }}>Bank transfer</div>
            </div>
            <div style={{ background: NAVY, borderRadius: 14, padding: '16px 20px' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: SAND }}>OUTSIDE NIGERIA, BY CARD</div>
              <div style={{ fontSize: isVert ? 42 : 40, fontWeight: 800, letterSpacing: '0.01em' }}>
                LaunchGood
              </div>
              <div style={{ fontSize: isVert ? 20 : 17, fontWeight: 600 }}>Use the button on our website</div>
            </div>
          </div>
          <div style={{ marginTop: 16, fontSize: isVert ? 22 : 20, fontWeight: 600 }}>
            <span style={{ color: SAND }}>WhatsApp / Inquiries:</span>{' '}
            {campaignData.contacts.map((c) => c.display).join('  /  ')}
          </div>
        </div>

        <div
          style={{
            background: IVORY,
            borderRadius: 20,
            padding: isVert ? '22px' : '20px',
            display: 'flex',
            flexDirection: isVert ? 'row' : 'column',
            alignItems: 'center',
            justifyContent: isVert ? 'space-between' : 'center',
            gap: 14,
            color: NAVY,
          }}
        >
          <Img
            src={staticFile('qr/donate-qr.svg')}
            style={{ width: isVert ? 150 : 175, height: isVert ? 150 : 175 }}
          />
          <div style={{ textAlign: isVert ? 'left' : 'center' }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: BLUE, textTransform: 'uppercase' }}>
              Scan or Visit Online
            </div>
            <div style={{ fontSize: isVert ? 24 : 18, fontWeight: 800, marginTop: 4 }}>
              {campaignData.websiteDomain}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MosqueTour: React.FC<MosqueTourProps> = ({ orientation }) => {
  ensureOutfitFontsLoaded();

  const transitionTiming = linearTiming({ durationInFrames: 15 });

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={135}>
        <IntroScene orientation={orientation} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={165}>
        <RenderScene
          orientation={orientation}
          image="renders/05-aerial-site-masterplan.webp"
          stepLabel="Site Masterplan"
          kicker="Abeokuta–Ibadan Road · Orile Emere"
          title="4-in-1 Self-Sustaining Islamic Complex"
          subtitle="Ribbed golden dome, twin minarets, interlocked courtyard parking, annex, and 5 Waqf commercial shops."
          scaleFrom={1.08}
          scaleTo={1.0}
          panYFrom={-2}
          panYTo={1}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={180}>
        <RenderScene
          orientation={orientation}
          image="renders/04-main-mosque-hero-perspective.webp"
          stepLabel="Main Mosque"
          kicker="Architectural Landmark"
          title="Two-Storey Mosque & Twin Golden Minarets"
          subtitle="Arched mosaic galleries, calligraphy friezes, and illuminated stone facade designed for generations."
          scaleFrom={1.0}
          scaleTo={1.09}
          panXFrom={2}
          panXTo={-2}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={150}>
        <RenderScene
          orientation={orientation}
          image="renders/01-main-mosque-front.webp"
          stepLabel="Courtyard Approach"
          kicker="Main Elevation & Parking"
          title="Walk Through the Arched Colonnade"
          subtitle="663 m² of pre-cast interlocking courtyard paving, palm-lined walkways, and organized worshipper bays."
          scaleFrom={1.0}
          scaleTo={1.11}
          panYFrom={1}
          panYTo={-1}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={180}>
        <RenderScene
          orientation={orientation}
          image="renders/06-interior-entrance-threshold.webp"
          stepLabel="Inside The Mosque"
          kicker="Sanctuary Walk-In"
          badge="Illustrative Interior Concept"
          title="Step Inside Into Peace & Light"
          subtitle="Grand arched double-leaf wooden doors opening onto polished glazed tiles and emerald prayer rows."
          scaleFrom={1.0}
          scaleTo={1.14}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={180}>
        <RenderScene
          orientation={orientation}
          image="renders/07-interior-main-prayer-hall.webp"
          stepLabel="Main Prayer Hall"
          kicker="Ground Floor & Mezzanine"
          badge="Illustrative Interior Concept"
          title="Two-Storey Galleries, P.O.P Ceiling & Mihrab"
          subtitle="Sleek 50mm stainless-steel mezzanine balustrades, tall arched lattice windows, and serene Qibla focal wall."
          scaleFrom={1.02}
          scaleTo={1.12}
          panYFrom={1.5}
          panYTo={-1.5}
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={210}>
        <SplitShowcaseScene orientation={orientation} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />

      <TransitionSeries.Sequence durationInFrames={345}>
        <ClosingCtaScene orientation={orientation} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
