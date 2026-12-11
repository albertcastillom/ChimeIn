import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Playlists from './pages/Playlists.jsx'
import Upload from './pages/Upload.jsx'
import Account from './pages/Account.jsx'
import PlaylistDetail from './pages/PlaylistDetail.jsx'

function App() {
  

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="playlists" element={<Playlists />} />
          <Route path="upload" element={<Upload />} />
          <Route path="account" element={<Account />} />
          <Route path="playlists/:id" element={<PlaylistDetail />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
