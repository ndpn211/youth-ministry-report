import React from 'react';
import { Tooltip } from 'antd';
import { Info } from 'lucide-react';

export interface UnderlineTabItem {
  key: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface UnderlineTabBarProps {
  items: UnderlineTabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  stickyTop?: number;
  infoTooltip?: string;
  extra?: React.ReactNode;
}

export const UnderlineTabBar: React.FC<UnderlineTabBarProps> = ({
  items,
  activeKey,
  onChange,
  stickyTop = 52,
  infoTooltip,
  extra,
}) => {
  return (
    <div
      className="gh-underline-bar"
      style={{
        top: stickyTop,
      }}
    >
      <div className="gh-underline-scroll" role="tablist">
        {items.map((item) => {
          const isActive = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`gh-underline-tab ${isActive ? 'active' : ''}`}
              onClick={() => onChange(item.key)}
            >
              {item.icon && <span className="gh-underline-icon">{item.icon}</span>}
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span className="gh-underline-count">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {(infoTooltip || extra) && (
        <div className="gh-underline-extra">
          {extra}
          {infoTooltip && (
            <Tooltip title={infoTooltip} placement="bottomRight">
              <button
                type="button"
                className="gh-underline-info-btn"
                aria-label="Thông tin"
              >
                <Info size={15} />
              </button>
            </Tooltip>
          )}
        </div>
      )}
    </div>
  );
};
