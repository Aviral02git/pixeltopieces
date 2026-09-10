const fs = require('fs');

// 1. Update Navbar.tsx
const navbarPath = 'E:/pxp/apps/web/src/components/Navbar.tsx';
let navbarCode = fs.readFileSync(navbarPath, 'utf8');

const targetStr = '<Link\n            to=" /visiting-cards\';
const replacementStr = '<Link\n to=\/visiting-cards\\n className={ ext-sm font-semibold transition-colors py-1 relative }\n >\n Visiting Cards\n </Link>\n <Link\n to=\/about\\n className={ ext-sm font-semibold transition-colors py-1 relative }\n >\n About\n </Link>\n <Link\n to=\/contact\\n className={ ext-sm font-semibold transition-colors py-1 relative }\n >\n Contact\n </Link>';

// Let's replace the whole nav block
const navRegex = /<nav className=\hidden md:flex items-center gap-8\>([\s\S]*?)<\/nav>/;
const newNavContent = <nav className=\hidden md:flex items-center gap-8\>
 <Link
 to=\/\
 className={\ ext-sm font-semibold transition-colors py-1 relative \\}
 >
 Home
 </Link>
 <Link
 to=\/visiting-cards\
 className={\ ext-sm font-semibold transition-colors py-1 relative \\}
 >
 Visiting Cards
 </Link>
 <Link
 to=\/about\
 className={\ ext-sm font-semibold transition-colors py-1 relative \\}
 >
 About
 </Link>
 <Link
 to=\/contact\
 className={\ ext-sm font-semibold transition-colors py-1 relative \\}
 >
 Contact
 </Link>
 </nav>;

if (navbarCode.includes('/about')) {
 console.log('Navbar already contains /about link.');
} else {
 navbarCode = navbarCode.replace(navRegex, newNavContent);
 fs.writeFileSync(navbarPath, navbarCode, 'utf8');
 console.log('Navbar.tsx successfully updated with About and Contact links.');
}

// 2. Update App.tsx
const appPath = 'E:/pxp/apps/web/src/App.tsx';
const appCode = import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import ProductDetailPage from './pages/ProductDetailPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AccountPage from './pages/AccountPage';

export default function App() {
 return (
 <BrowserRouter>
 <AuthProvider>
 <div className=\min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 selection:bg-emerald-100 selection:text-emerald-900\>
 <Navbar />
 <main className=\flex-1\>
 <Routes>
 <Route path=\/\ element={<HomePage />} />
 <Route path=\/visiting-cards\ element={<CategoryPage />} />
 <Route path=\/category/:category\ element={<CategoryPage />} />
 <Route path=\/visiting-cards/:slug\ element={<ProductDetailPage />} />
 <Route path=\/category/:category/:slug\ element={<ProductDetailPage />} />
 <Route path=\/about\ element={<AboutPage />} />
 <Route path=\/contact\ element={<ContactPage />} />
 <Route path=\/login\ element={<LoginPage />} />
 <Route path=\/signup\ element={<SignupPage />} />
 <Route path=\/account\ element={<AccountPage />} />
 </Routes>
 </main>
 <footer className=\bg-white border-t border-gray-200 py-10 text-xs text-gray-500\>
 <div className=\max-w-7xl mx-auto px-4 sm:px-6 lg:px-8\>
 <div className=\grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-left\>
 <div className=\space-y-3\>
 <div className=\font-extrabold text-base text-gray-900 tracking-tight\>
 Pixel<span className=\text-emerald-700\>To</span>Pieces
 </div>
 <p className=\text-gray-500 text-xs leading-relaxed\>
 Commercial Heidelberg offset printing facility in Bangalore. High-volume business cards, precision trim, and automated proofing.
 </p>
 </div>
 <div>
 <h4 className=\font-bold text-gray-900 uppercase tracking-wider mb-3 text-[11px]\>Print Catalog</h4>
 <ul className=\space-y-2\>
 <li>
 <Link to=\/visiting-cards\ className=\text-gray-600 hover:text-gray-900 transition-colors\>
 Visiting Cards
 </Link>
 </li>
 </ul>
 </div>
 <div>
 <h4 className=\font-bold text-gray-900 uppercase tracking-wider mb-3 text-[11px]\>Company &amp; Press</h4>
 <ul className=\space-y-2\>
 <li>
 <Link to=\/about\ className=\text-gray-600 hover:text-gray-900 transition-colors\>
 About Heidelberg Press
 </Link>
 </li>
 <li>
 <Link to=\/contact\ className=\text-gray-600 hover:text-gray-900 transition-colors\>
 Contact Press Support
 </Link>
 </li>
 </ul>
 </div>
 <div>
 <h4 className=\font-bold text-gray-900 uppercase tracking-wider mb-3 text-[11px]\>Press Facility</h4>
 <p className=\text-gray-600 mb-2\>Bangalore Production Hub</p>
 <a href=\mailto:teampixeltopieces@gmail.com\ className=\font-semibold text-emerald-700 hover:underline\>
 teampixeltopieces@gmail.com
 </a>
 </div>
 </div>
 <div className=\pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left\>
 <span className=\font-medium text-gray-700\>PixelToPieces In-House Precision Commercial Press</span>
 <span>&copy; {new Date().getFullYear()} PixelToPieces &bull; All rights reserved.</span>
 </div>
 </div>
 </footer>
 </div>
 </AuthProvider>
 </BrowserRouter>
 );
}
;

fs.writeFileSync(appPath, appCode, 'utf8');
console.log('App.tsx successfully updated with routes and footer navigation.');
