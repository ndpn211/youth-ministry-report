import React, { useEffect, useRef, useState } from 'react';
import { Button, Space, Tooltip, Typography } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Minimize2, Moon, Sun } from 'lucide-react';
import { SLIDE_DEFINITIONS } from '../data/mockData';
import type { ReportData } from '../types/report';

const { Text } = Typography;

interface PresentationModeProps {
  open: boolean;
  currentSlideIndex: number; // 0..5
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
  metadata,
  renderSlide,
}) => {
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= SLIDE_DEFINITIONS.length) return;
    setDirection(nextIdx > currentSlideIndex ? 1 : -1);
    onSlideChange(nextIdx);
  };

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (currentSlideIndex < SLIDE_DEFINITIONS.length - 1) {
          setDirection(1);
          onSlideChange(currentSlideIndex + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (currentSlideIndex > 0) {
          setDirection(-1);
          onSlideChange(currentSlideIndex - 1);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, currentSlideIndex, onSlideChange, onExit]);

  if (!open) return null;

  const currentSlide = SLIDE_DEFINITIONS[currentSlideIndex];

  return (
    <div
      className="presentation-overlay"
      onTouchStart={(e) => {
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
      {/* Top Floating Controls */}
      <div
        style={{
          position: 'fixed',
          top: 10,
          right: 16,
          zIndex: 1030,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Tooltip title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
          <Button
            size="small"
            shape="circle"
            icon={isDark ? <Sun size={14} /> : <Moon size={14} />}
            onClick={onToggleTheme}
            style={{
              background: 'rgba(15, 23, 42, 0.6)',
              color: '#f8fafc',
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          />
        </Tooltip>
        <Button
          size="small"
          icon={<Minimize2 size={14} />}
          onClick={onExit}
          style={{
            background: 'rgba(15, 23, 42, 0.65)',
            color: '#f8fafc',
            borderColor: 'rgba(255,255,255,0.2)',
            borderRadius: 999,
          }}
        >
          Thoát (Esc)
        </Button>
      </div>

      {/* Left / Right Translucent Edge Navigation */}
      <button
        type="button"
        className="presentation-nav-btn presentation-nav-prev"
        disabled={currentSlideIndex === 0}
        onClick={() => goTo(currentSlideIndex - 1)}
        aria-label="Slide trước"
      >
        <ChevronLeft size={22} />
      </button>

      <button
        type="button"
        className="presentation-nav-btn presentation-nav-next"
        disabled={currentSlideIndex === SLIDE_DEFINITIONS.length - 1}
        onClick={() => goTo(currentSlideIndex + 1)}
        aria-label="Slide tiếp theo"
      >
        <ChevronRight size={22} />
      </button>

      {/* 16:9 Stage */}
      <div className="presentation-stage">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 10,
            marginBottom: 14,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
            {metadata.churchName} • {metadata.departmentName}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Năm {metadata.fiscalYear}
          </Text>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentSlide.key}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            {renderSlide(currentSlideIndex, true)}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Progress Bar */}
      <div
        style={{
          position: 'fixed',
          bottom: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1030,
          background: 'rgba(15, 23, 42, 0.78)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 999,
          padding: '6px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          color: '#f8fafc',
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5 }}>
          {currentSlideIndex + 1} / {SLIDE_DEFINITIONS.length}
        </span>

        <Space size={6}>
          {SLIDE_DEFINITIONS.map((s, idx) => (
            <Tooltip key={s.key} title={s.shortTitle}>
              <button
                type="button"
                onClick={() => goTo(idx)}
                aria-label={s.shortTitle}
                style={{
                  width: idx === currentSlideIndex ? 22 : 8,
                  height: 8,
                  borderRadius: 999,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background:
                    idx === currentSlideIndex ? '#3b82f6' : 'rgba(255, 255, 255, 0.3)',
                }}
              />
            </Tooltip>
          ))}
        </Space>

        <span
          style={{
            fontSize: 12,
            color: 'rgba(248, 250, 252, 0.8)',
            maxWidth: 180,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {currentSlide.shortTitle}
        </span>
      </div>
    </div>
  );
};
