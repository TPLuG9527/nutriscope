import { PropsWithChildren } from 'react';
import './app.scss';

if (process.env.TARO_ENV === 'h5') {
  require('./h5-overrides.scss');
}

function App({ children }: PropsWithChildren) {
  return children;
}

export default App;
