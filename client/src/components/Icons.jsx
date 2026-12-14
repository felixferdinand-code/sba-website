const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

const make = (paths) => function Icon({ size = 20, className = '', ...rest }) {
  return <svg {...base} width={size} height={size} className={className} {...rest}>{paths}</svg>
}

export const ArrowRight = make(<><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>)
export const ArrowUpRight = make(<><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>)
export const ChevronDown = make(<path d="m6 9 6 6 6-6" />)
export const ChevronLeft = make(<path d="m15 18-6-6 6-6" />)
export const ChevronRight = make(<path d="m9 18 6-6-6-6" />)
export const Menu = make(<><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>)
export const Close = make(<><path d="m6 6 12 12" /><path d="m18 6-12 12" /></>)
export const Search = make(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>)
export const Cart = make(<><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M3 4h2l2.2 10.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L20 8H6" /></>)
export const Check = make(<path d="m5 12 4.5 4.5L19 7" />)
export const CheckCircle = make(<><circle cx="12" cy="12" r="9" /><path d="m8 12 2.6 2.6L16 9" /></>)
export const Phone = make(<path d="M6.6 3h3l1.6 4.2-2 1.4a12.5 12.5 0 0 0 6.2 6.2l1.4-2L21 14.4v3a2.6 2.6 0 0 1-2.8 2.6A17.4 17.4 0 0 1 3.4 5.8 2.6 2.6 0 0 1 6 3Z" />)
export const Mail = make(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>)
export const MapPin = make(<><path d="M20 10c0 5.2-8 11-8 11s-8-5.8-8-11a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.6" /></>)
export const Clock = make(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>)
export const Shield = make(<><path d="M12 3 5 6v5.5c0 4.5 3 8 7 9.5 4-1.5 7-5 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>)
export const Layers = make(<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /><path d="m3 17.5 9 5 9-5" /></>)
export const Building = make(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" /><path d="M10 21v-3h4v3" /></>)
export const Factory = make(<><path d="M3 21V10l6 3V10l6 3V7l6 3v11H3Z" /><path d="M7 21v-4M13 21v-4M19 21v-2" /></>)
export const Wrench = make(<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6l-3 3-2-2 3-3Z" />)
export const Chart = make(<><path d="M4 20V4" /><path d="M4 20h16" /><path d="m7 15 4-4 3 3 5-6" /></>)
export const Users = make(<><circle cx="9" cy="8" r="3.2" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 5.2a3 3 0 0 1 0 5.6" /><path d="M17.5 14.4A5.5 5.5 0 0 1 21 20" /></>)
export const User = make(<><circle cx="12" cy="8" r="3.4" /><path d="M5 20a7 7 0 0 1 14 0" /></>)
export const Logout = make(<><path d="M9 4H5v16h4" /><path d="M15 8l4 4-4 4" /><path d="M19 12H9" /></>)
export const Dashboard = make(<><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /></>)
export const Box = make(<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5" /><path d="M12 12v9" /></>)
export const Folder = make(<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />)
export const FileText = make(<><path d="M6 3h8l5 5v13H6V3Z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" /></>)
export const Plus = make(<><path d="M12 5v14" /><path d="M5 12h14" /></>)
export const Minus = make(<path d="M5 12h14" />)
export const Edit = make(<><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m14 6 4 4" /></>)
export const Trash = make(<><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v5M14 11v5" /></>)
export const Download = make(<><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M4 20h16" /></>)
export const Printer = make(<><path d="M7 8V3h10v5" /><rect x="3" y="8" width="18" height="8" rx="2" /><path d="M7 13h10v8H7z" /></>)
export const Filter = make(<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />)
export const External = make(<><path d="M14 4h6v6" /><path d="M20 4 10 14" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>)
export const WhatsApp = make(<path d="M20 11.6a8 8 0 0 1-11.9 7L4 20l1.4-4A8 8 0 1 1 20 11.6Z" />)
export const Star = make(<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />)
export const Calendar = make(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></>)
export const Alert = make(<><path d="M12 4 3 20h18L12 4Z" /><path d="M12 10v4M12 17.5v.1" /></>)
export const Refresh = make(<><path d="M20 8a8 8 0 1 0 1 6" /><path d="M20 3v5h-5" /></>)
export const Copy = make(<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></>)
export const Sliders = make(<><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>)
export const Home = make(<><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></>)
export const Send = make(<><path d="m21 3-9 18-2-8-8-2 19-8Z" /><path d="M21 3 10 13" /></>)
export const Sparkle = make(<><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><path d="m6 6 2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></>)
export const Ruler = make(<><rect x="2" y="8" width="20" height="8" rx="1.5" /><path d="M6 8v3M10 8v3M14 8v3M18 8v3" /></>)
export const Briefcase = make(<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V4h6v3" /><path d="M3 12h18" /></>)
export const TrendingUp = make(<><path d="m3 17 6-6 4 4 7-8" /><path d="M15 7h5v5" /></>)
export const Award = make(<><circle cx="12" cy="9" r="5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>)
export const Target = make(<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" /></>)
export const Truck = make(<><path d="M3 6h10v10H3z" /><path d="M13 9h4l3 3v4h-7" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></>)
export const Wallet = make(<><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18" /><path d="M16 14h2" /></>)
export const LogOut = make(<><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M15 8l4 4-4 4" /><path d="M19 12H9" /></>)
