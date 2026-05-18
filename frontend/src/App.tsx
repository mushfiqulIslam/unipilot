import { Routes, Route, Link } from 'react-router-dom';
import { HomePage } from './pages/Home';
import { DataPage } from './pages/Data';
import { ItemsPage } from './pages/Items';

export function App() {
  return (
    <>
      <header>
        <h1>Learning Futures Hackathon</h1>
        <p>Build the future of learning with data</p>
      </header>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/data">Dataset</Link>
        <Link to="/items">Technical Reference</Link>
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/data" element={<DataPage />} />
          <Route path="/items" element={<ItemsPage />} />
        </Routes>
      </div>
    </>
  );
}
