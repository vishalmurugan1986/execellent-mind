import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DateFields, toIso } from '@/components/forms';
import { Screen } from '@/components/Screen';
import { Body, Button, Card, Field, H1, Txt } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';

const onlyDigits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

/** Forgotten PIN (or old password): the child's date of birth confirms it, then a new PIN is set. */
export default function Forgot() {
  const { t } = useT();
  const { profiles, resetPin } = useApp();
  const { u } = useLocalSearchParams<{ u?: string }>();
  const user = profiles.find((p) => p.email === u);
  const [dob, setDob] = useState({ d: '', m: '', y: '' });
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!user) return <Redirect href="/login" />;

  const submit = async () => {
    if (!toIso(dob) || !pin || !confirm) return setMsg({ ok: false, text: t('errRequired') });
    if (!/^\d{4}$/.test(pin)) return setMsg({ ok: false, text: t('errPin') });
    if (pin !== confirm) return setMsg({ ok: false, text: t('errPinMatch') });
    const ok = await resetPin(user.email, toIso(dob), pin);
    setMsg(ok ? { ok: true, text: t('pinSaved') } : { ok: false, text: t('errDob') });
    if (ok) setTimeout(() => router.back(), 1200);
  };

  return (
    <Screen back>
      <View style={{ alignItems: 'center' }}>
        <Card style={{ width: 560, maxWidth: '100%', gap: 20 }} pad={40}>
          <H1>{t('resetPinTitle')}</H1>
          <Body>{t('resetPinBody', { name: user.firstName })}</Body>
          <DateFields value={dob} onChange={setDob} />
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Field style={{ flex: 1 }} label={t('newPin')} value={pin} onChangeText={(v) => setPin(onlyDigits(v))} keyboardType="number-pad" maxLength={4} secureTextEntry />
            <Field style={{ flex: 1 }} label={t('confirmPin')} value={confirm} onChangeText={(v) => setConfirm(onlyDigits(v))} keyboardType="number-pad" maxLength={4} secureTextEntry onSubmitEditing={submit} />
          </View>
          {msg && <Txt style={{ color: msg.ok ? C.good : C.coral, fontFamily: F.semibold }}>{msg.text}</Txt>}
          <Button title={t('save')} onPress={submit} />
        </Card>
      </View>
    </Screen>
  );
}
