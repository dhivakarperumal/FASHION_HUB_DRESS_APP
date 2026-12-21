import { useCallback, useState } from 'react';
import { RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';

export default function useAdminRefresh(onRefresh) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh, refreshing]);

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={handleRefresh}
      colors={[colors.secondary]}
      tintColor={colors.secondary}
    />
  );
}
