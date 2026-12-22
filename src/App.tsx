import { lazy, Suspense, useEffect, useState } from 'react';
import { ParentApp } from './features/main/ParentApp';
import { Loading } from './ui/components';

// 부모 기기에는 관리자 화면 코드를 내려받지 않게 분리한다
const AdminApp = lazy(() => import('./features/admin/AdminApp').then((m) => ({ default: m.AdminApp })));

export function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);
  return hash.startsWith('#/admin') ? (
    <Suspense fallback={<Loading />}>
      <AdminApp />
    </Suspense>
  ) : (
    <ParentApp />
  );
}
