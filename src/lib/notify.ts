import { Alert, Platform } from 'react-native';

/** Simple message popup that also works on the website (Alert is a no-op on web). */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

/** Yes/no confirmation that works on phone and web. */
export function confirm(title: string, message: string, onYes: () => void, yesLabel = 'Po') {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Anulo', style: 'cancel' },
    { text: yesLabel, style: 'destructive', onPress: onYes },
  ]);
}
