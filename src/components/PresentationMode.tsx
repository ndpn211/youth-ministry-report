import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Tooltip } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Minimize2, Moon, Sun } from 'lucide-react';
import { SLIDE_DEFINITIONS } from '../data/mockData';
import type { ReportData } from '../types/report';

interface PresentationModeProps {
  open: boolean;
  currentSlideIndex: number; // 0..4
  onSlideChange: (index: number) => void;
  onExit: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  metadata: ReportData['metadata'];
  renderSlide: (index: number, isPresentation: boolean) => React.ReactNode;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 48 : -48,
    opacity: 0,
    scale: 0.99,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -48 : 48,
    opacity: 0,
    scale: 0.99,
  }),
};

export const PresentationMode: React.FC<PresentationModeProps> = ({
  open,
  currentSlideIndex,
  onSlideChange,
  onExit,
  isDark,
  onToggleTheme,
  renderSlide,
}) => {
  const [direction, setDirection] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 2500);
  }, []);

  const goTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= SLIDE_DEFINITIONS.length) return;
      setDirection(nextIdx > currentSlideIndex ? 1 : -1);
      onSlideChange(nextIdx);
    },
    [currentSlideIndex, onSlideChange],
  );

  useEffect(() => {
    if (!open) return;
    revealControls();

    const triggerResize = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 120);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (currentSlideIndex < SLIDE_DEFINITIONS.length - 1) {
          goTo(currentSlideIndex + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (currentSlideIndex > 0) {
          goTo(currentSlideIndex - 1);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(triggerResize);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [open, currentSlideIndex, goTo, onExit, revealControls]);

  if (!open) return null;

  const currentSlide = SLIDE_DEFINITIONS[currentSlideIndex];

  return (
    <div
      className="presentation-overlay"
      onMouseMove={revealControls}
      onTouchStart={(e) => {
        revealControls();
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX.current;
        if (deltaX < -55 && currentSlideIndex < SLIDE_DEFINITIONS.length - 1) {
          goTo(currentSlideIndex + 1);
        } else if (deltaX > 55 && currentSlideIndex > 0) {
          goTo(currentSlideIndex - 1);
        }
        touchStartX.current = null;
      }}
    >
      {/* Auto-hide Top-Right Floating Controls */}
      <div
        style={{
          position: 'fixed',
          top: 10,
          right: 12,
          zIndex: 1030,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          opacity: controlsVisible ? 0.85 : 0,
          pointerEvents: controlsVisible ? 'auto' : 'none',
          transition: 'opacity 0.25s ease',
        }}
      >
        <Tooltip title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
          <Button
            size="small"
            shape="circle"
            icon={isDark ? <Sun size={13} /> : <Moon size={13} />}
            onClick={onToggleTheme}
            style={{
              background: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(8px)',
              color: '#f8fafc',
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          />
        </Tooltip>
        <Button
          size="small"
          icon={<Minimize2 size={13} />}
          onClick={onExit}
          style={{
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(8px)',
            color: '#f8fafc',
            borderColor: 'rgba(255,255,255,0.2)',
            borderRadius: 999,
            fontSize: 12,
          }}
        >
          Thoát (Esc)
        </Button>
      </div>

      {/* Subtle Clickable Left / Right Edge Zones */}
      {currentSlideIndex > 0 && (
        <div
          onClick={() => goTo(currentSlideIndex - 1)}
          style={{
            position: 'fixed',
            top: 64,
            bottom: 24,
            left: 0,
            width: 18,
            zIndex: 1015,
            cursor: 'w-resize',
          }}
          aria-hidden="true"
        />
      )}
      {currentSlideIndex < SLIDE_DEFINITIONS.length - 1 && (
        <div
          onClick={() => goTo(currentSlideIndex + 1)}
          style={{
            position: 'fixed',
            top: 64,
            bottom: 24,
            right: 0,
            width: 18,
            zIndex: 1015,
            cursor: 'e-resize',
          }}
          aria-hidden="true"
        />
      )}

      {/* Auto-hide Translucent Left / Right Edge Navigation */}
      <button
        type="button"
        className="presentation-nav-btn presentation-nav-prev"
        disabled={currentSlideIndex === 0}
        onClick={() => goTo(currentSlideIndex - 1)}
        aria-label="Slide trước"
        style={{
          opacity: controlsVisible && currentSlideIndex > 0 ? 0.65 : 0,
          pointerEvents: controlsVisible && currentSlideIndex > 0 ? 'auto' : 'none',
        }}
      >
        <ChevronLeft size={20} />
      </button>

      <button
        type="button"
        className="presentation-nav-btn presentation-nav-next"
        disabled={currentSlideIndex === SLIDE_DEFINITIONS.length - 1}
        onClick={() => goTo(currentSlideIndex + 1)}
        aria-label="Slide tiếp theo"
        style={{
          opacity:
            controlsVisible && currentSlideIndex < SLIDE_DEFINITIONS.length - 1 ? 0.65 : 0,
          pointerEvents:
            controlsVisible && currentSlideIndex < SLIDE_DEFINITIONS.length - 1 ? 'auto' : 'none',
        }}
      >
        <ChevronRight size={20} />
      </button>

      {/* Edge-to-Edge Fullscreen Stage */}
      <div className="presentation-stage">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentSlide.key}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: 'easeOut' }}
            style={{ width: '100%' }}
          >
            {renderSlide(currentSlideIndex, true)}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
