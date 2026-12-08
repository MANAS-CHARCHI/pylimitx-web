import React from 'react';

export function PythonLogo({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-label="Python Logo" role="img">
      <defs>
        <linearGradient id="pyBlue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#387EB8" />
          <stop offset="100%" stopColor="#366994" />
        </linearGradient>
        <linearGradient id="pyYellow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE873" />
          <stop offset="100%" stopColor="#FFC331" />
        </linearGradient>
      </defs>
      <path
        fill="url(#pyBlue)"
        d="M63.4 10.7c-26.2 0-24.6 11.4-24.6 11.4l.03 11.8h25v3.5H28.9s-16.8-1.9-16.8 24.5c0 26.4 14.7 25.5 14.7 25.5h8.7V75.1s-.5-14.7 14.4-14.7h24.8s13.9.2 13.9-13.5V24.4s2.1-13.7-25.2-13.7zm-13.8 7.9a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"
      />
      <path
        fill="url(#pyYellow)"
        d="M64.6 117.3c26.2 0 24.6-11.4 24.6-11.4l-.03-11.8h-25v-3.5h34.9s16.8 1.9 16.8-24.5c0-26.4-14.7-25.5-14.7-25.5h-8.7v12.3s.5 14.7-14.4 14.7H53.3s-13.9-.2-13.9 13.5v22.5s-2.1 13.7 25.2 13.7zm13.8-7.9a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"
      />
    </svg>
  );
}

export function DjangoLogo({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-label="Django Logo" role="img">
      <rect x="8" y="8" width="112" height="112" rx="22" fill="#092E20" stroke="#10B981" strokeOpacity="0.4" strokeWidth="3" />
      <path
        fill="#44B78B"
        d="M57.6 31h12.2v56.6c-6.3 1.2-10.9 1.7-15.9 1.7-15 0-22.8-6.8-22.8-19.8 0-12.5 8.3-20.7 21.1-20.7 2 0 3.5.2 5.4.7V31zm0 28.4c-1.4-.5-2.6-.7-4.1-.7-6.2 0-9.8 3.9-9.8 10.6 0 6.6 3.4 10.2 9.7 10.2 1.4 0 2.5-.1 4.2-.3V59.4zM90.5 49.6v28.3c0 9.8-.7 14.5-2.9 18.5-2 3.9-4.7 6.3-10.2 9.1l-11.3-5.4c5.5-2.6 8.2-4.8 9.8-8.2 1.7-3.5 2.3-7.6 2.3-18.3V49.6h12.3zm-12.3-18.6h12.3v12.6H78.2V31z"
      />
    </svg>
  );
}

export function FastAPILogo({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-label="FastAPI Logo" role="img">
      <circle cx="64" cy="64" r="56" fill="#05998B" />
      <path
        fill="#FFFFFF"
        d="M68.2 22L36.5 72.2h23.8l-4.5 33.8 35.7-50.2H67.7L68.2 22z"
      />
    </svg>
  );
}

export function RedisLogo({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-label="Redis Logo" role="img">
      <path
        fill="#A41E11"
        d="M114.6 84.7c-5.4 2.8-33.5 14.3-39.6 17.4-6 3.1-9.4 3.1-14.2.8C56 100.7 25.7 88 20.5 85.4c-2.6-1.3-4.1-2.5-4.1-4V69.6s39.2-8.5 45.6-11c6.4-2.5 8.6-2.6 14-.5 5.4 2.1 37.8 11.4 42.6 13.1v10.1c0 1.4-1.4 2.5-4 3.4z"
      />
      <path
        fill="#D82C20"
        d="M114.6 73.2c-5.4 2.8-33.5 14.3-39.6 17.4-6 3.1-9.4 3.1-14.2.8C56 89.2 25.7 76.5 20.5 73.9c-5.3-2.6-5.4-4.5-.2-6.8 5.2-2.3 35.1-14.1 40.9-16.4 5.8-2.3 9-2.2 13.7-.4 4.7 1.8 34.4 13.7 39.6 15.9 5.3 2.2 5.4 4.2.1 7z"
      />
      <path
        fill="#A41E11"
        d="M114.6 62.6c-5.4 2.8-33.5 14.3-39.6 17.4-6 3.1-9.4 3.1-14.2.8C56 78.6 25.7 65.9 20.5 63.3c-2.6-1.3-4.1-2.5-4.1-4V47.5s39.2-8.5 45.6-11c6.4-2.5 8.6-2.6 14-.5 5.4 2.1 37.8 11.4 42.6 13.1v10.1c0 1.4-1.4 2.5-4 3.4z"
      />
      <path
        fill="#D82C20"
        d="M114.6 51.1c-5.4 2.8-33.5 14.3-39.6 17.4-6 3.1-9.4 3.1-14.2.8C56 67.1 25.7 54.4 20.5 51.8c-5.3-2.6-5.4-4.5-.2-6.8 5.2-2.3 35.1-14.1 40.9-16.4 5.8-2.3 9-2.2 13.7-.4 4.7 1.8 34.4 13.7 39.6 15.9 5.3 2.2 5.4 4.2.1 7z"
      />
      <polygon fill="#FFFFFF" points="78.2,37.8 85.4,41.2 76.2,44.4 73.2,49.4 69.2,44.2 59.5,43.7 66.5,39.7 65.6,34.4 73.1,37.2 80.5,33.6" />
      <ellipse fill="#FFFFFF" cx="47.2" cy="49.2" rx="9.4" ry="4.1" />
      <polygon fill="#FFFFFF" points="73.2,52.2 91.5,52.5 82.8,59.5" />
    </svg>
  );
}

export function PylimitxMark({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-label="pylimitx Emblem" role="img">
      <defs>
        <linearGradient id="pxGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="50%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <path
        d="M32 4L56 14v17c0 14.7-10.2 27.6-24 31C18.2 58.6 8 45.7 8 31V14L32 4z"
        fill="#ffffff"
        stroke="url(#pxGrad)"
        strokeWidth="3.5"
      />
      <path
        d="M35 16L22 34h10l-3 14 13-18H32l3-14z"
        fill="url(#pxGrad)"
      />
    </svg>
  );
}
