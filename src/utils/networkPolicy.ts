interface NetworkConnection {
  effectiveType?: string;
  saveData?: boolean;
}

type NavigatorWithConnection = Navigator & {
  connection?: NetworkConnection;
};

export function shouldPreloadMedia(): boolean {
  if (!navigator.onLine) {
    return false;
  }

  const connection = (navigator as NavigatorWithConnection).connection;

  // Browser does not support Network Information API
  if (!connection) {
    return true;
  }

  // Respect data-saving preference
  if (connection.saveData) {
    return false;
  }

  // Avoid preloading on slow networks
  if (
    connection.effectiveType === "slow-2g" ||
    connection.effectiveType === "2g" ||
    connection.effectiveType === "3g"
  ) {
    return false;
  }

  return true;
}
