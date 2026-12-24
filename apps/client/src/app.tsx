import { Text, View } from '@tarojs/components';
import { Component, type ErrorInfo, type PropsWithChildren } from 'react';
import './app.scss';

if (process.env.TARO_ENV === 'h5') {
  require('./h5-overrides.scss');
}

interface ErrorBoundaryState {
  errorMessage: string | null;
}

class AppErrorBoundary extends Component<PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { errorMessage: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { errorMessage: error?.message || String(error) || '渲染异常' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[NutriScope] render error:', error, info?.componentStack);
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <View className='ns-page'>
          <View className='ns-card' style={{ padding: '32rpx' }}>
            <Text style={{ display: 'block', fontSize: '30rpx', fontWeight: 700, marginBottom: '12rpx' }}>页面加载遇到异常</Text>
            <Text style={{ display: 'block', fontSize: '24rpx', color: '#4A504B', marginBottom: '20rpx' }}>{this.state.errorMessage}</Text>
            <View className='ns-share-pill' onClick={() => this.setState({ errorMessage: null })}><Text>重试加载</Text></View>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

function App({ children }: PropsWithChildren) {
  return <AppErrorBoundary>{children}</AppErrorBoundary>;
}

export default App;
