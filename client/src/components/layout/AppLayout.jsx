import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import TopBar from './TopBar';
import Sidebar from './Sidebar';
import SideMenu from './SideMenu';
import VoiceEntryModal from '../expense/VoiceEntryModal';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  return (
    <div className="app-shell">
      <TopBar onMenu={() => setMenuOpen(true)} />
      <main className="content"><Outlet /></main>
      <Sidebar onVoice={() => setVoiceOpen(true)} />
      <SideMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      {voiceOpen && <VoiceEntryModal onClose={() => setVoiceOpen(false)} />}
    </div>
  );
}
