const paths = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2" /></>,
  users: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m0-17a4 4 0 0 1 0 8m2 3q4 1 4 6" /></>,
  profile: <><circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0" /></>,
  clinic: <path d="M4 21V5q0-2 2-2h12q2 0 2 2v16M2 21h20M9 21v-6h6v6M12 6v6M9 9h6" />,
  search: <><circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" /></>,
  settings: <path d="M3 6h5m4 0h9M3 18h9m4 0h5M3 12h12m4 0h2M8 4h4v4H8zM15 10h4v4h-4zM12 16h4v4h-4z" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="M5 5l14 14M5 19 19 5" />,
  moon: <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  stethoscope: <path d="M7 3H4v5a5 5 0 0 0 10 0V3h-3M9 13v3a5 5 0 0 0 10 0v-3a2.5 2.5 0 1 1 .01 0" />,
  mail: <><rect x="2" y="4.5" width="20" height="15" rx="3" /><path d="m3 6 8 6a1.6 1.6 0 0 0 2 0l8-6" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14.5V17" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  hidden: <path d="m3 3 18 18M9.5 5.3 12 5c6.5 0 10 7 10 7s-.7 1.4-2.2 3M6 7C3.5 9 2 12 2 12s3.5 7 10 7q3 0 5.1-1.5M10 10a3 3 0 0 0 4 4" />,
  arrow: <path d="M4 12h16m-7-7 7 7-7 7" />,
  shield: <path d="M12 2c3 2 6 3 9 3.5v6c0 5-4 8.6-9 10.5-5-1.9-9-5.5-9-10.5v-6C6 5 9 4 12 2Zm-4 9.7 2.8 2.8 5.2-5.3" />,
  refresh: <path d="M20 4v6h-6m5.8-.3A8 8 0 0 0 4.5 9M4 20v-6h6m-5.8.3A8 8 0 0 0 19.5 15" />,
  exit: <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-4-4 4 4-4 4" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
