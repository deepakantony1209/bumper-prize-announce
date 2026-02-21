import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AudienceGrid from './components/Audience/AudienceGrid';
import OperatorConsole from './components/Admin/OperatorConsole';
import Layout from './components/Layout';
import AdminLogin from './components/Admin/AdminLogin';
import CsvUpload from './components/Admin/CsvUpload';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<AudienceGrid />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/operator" element={<OperatorConsole />} />
          <Route path="/admin/upload" element={<CsvUpload />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
