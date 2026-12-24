import React from 'react';

interface BrandMarkProps {
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="40" height="40" rx="11" fill="#15803D" />
    <path
      d="M20 7.5L30.2 11.9V19.5C30.2 25.9 25.8 31 20 32.8C14.2 31 9.8 25.9 9.8 19.5V11.9L20 7.5Z"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <rect x="16.4" y="18.2" width="7.2" height="6.2" rx="1.6" fill="#FFFFFF" />
    <path
      d="M17.8 18.2V16.2C17.8 15 18.8 14 20 14C21.2 14 22.2 15 22.2 16.2V18.2"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);
