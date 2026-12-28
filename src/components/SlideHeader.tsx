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
        alignItems: 'flex-start',
        gap: 12,
        marginBottom: 12,
      }}
    >
      <div>
        <Space size={8} align="center" style={{ marginBottom: 4 }}>
          <Tag
            color="blue"
            style={{
              borderRadius: 999,
              fontWeight: 600,
              fontSize: 12.5,
              paddingInline: 10,
              margin: 0,
            }}
          >
            Slide {slide.index} / {SLIDE_DEFINITIONS.length}
          </Tag>
          {isPresentation && (
            <Tag
              color="geekblue"
              style={{
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 12.5,
                margin: 0,
              }}
            >
              Chế độ trình chiếu
            </Tag>
          )}
        </Space>
        <Title
          level={isPresentation ? 2 : 3}
          style={{
            margin: 0,
            fontWeight: 800,
            fontSize: isPresentation ? 25 : 22,
            letterSpacing: '-0.015em',
          }}
        >
          {slide.title}
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          {slide.subtitle}
        </Text>
      </div>

      {extra && <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{extra}</div>}
    </div>
  );
};
