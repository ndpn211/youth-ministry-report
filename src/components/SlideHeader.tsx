import React from 'react';
import { Space, Tag, Typography } from 'antd';
import { SLIDE_DEFINITIONS } from '../data/mockData';
import type { SlideDefinition } from '../types/report';

const { Title, Text } = Typography;

interface SlideHeaderProps {
  slide: SlideDefinition;
  isPresentation?: boolean;
  extra?: React.ReactNode;
}

export const SlideHeader: React.FC<SlideHeaderProps> = ({
  slide,
  isPresentation = false,
  extra,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <Space size={8} align="center" wrap>
          <Title
            level={isPresentation ? 2 : 4}
            style={{
              margin: 0,
              fontWeight: 800,
              fontSize: isPresentation ? 24 : 18,
              letterSpacing: '-0.015em',
              lineHeight: 1.25,
            }}
          >
            {slide.title}
          </Title>
          <Tag
            color="blue"
            style={{
              borderRadius: 999,
              fontWeight: 600,
              fontSize: 11,
              lineHeight: '18px',
              paddingInline: 8,
              margin: 0,
            }}
          >
            {slide.index}/{SLIDE_DEFINITIONS.length}
          </Tag>
          {isPresentation && (
            <Tag
              color="geekblue"
              style={{
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 11,
                lineHeight: '18px',
                margin: 0,
              }}
            >
              Trình chiếu
            </Tag>
          )}
        </Space>
        {slide.subtitle && (
          <Text type="secondary" style={{ fontSize: 12.5, display: 'block', marginTop: 1 }}>
            {slide.subtitle}
          </Text>
        )}
      </div>

      {extra && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {extra}
        </div>
      )}
    </div>
  );
};
