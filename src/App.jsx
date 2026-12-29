import { lazy, Suspense } from 'react'
import { matchPath, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import * as assets from './assets'
import WindowTransition from './components/WindowTransition.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Home from './pages/Home.jsx'
import Projects from './pages/Projects.jsx'
import './App.css'

const Admin = lazy(() => import('./pages/Admin.jsx'))

// Route order determines whether the window panels open or close.
const pages = [
  { path: '/', Component: Home },
  { path: '/about', Component: About },
  { path: '/projects', Component: Projects },
  { path: '/contact', Component: Contact },
]

export default function App() {
  const { pathname } = useLocation()
  if (matchPath('/admin', pathname)) {
    return (
      <MainLayout>
        <Suspense fallback={<p>Loading admin...</p>}><Admin /></Suspense>
      </MainLayout>
    )
  }
  const depth = pages.findIndex(({ path }) => matchPath(path, pathname))

  return (
    <MainLayout>
      <link rel="icon" type="image/svg+xml" href={assets.kr} />
      <WindowTransition path={pathname} depth={depth}>
        <Routes>
          {pages.map(({ path, Component }) => (
            <Route key={path} path={path} element={<Component />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </WindowTransition>
    </MainLayout>
  )
}
