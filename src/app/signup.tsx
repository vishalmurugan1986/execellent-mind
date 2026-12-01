import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DateFields, GenderPicker, toIso } from '@/components/forms';
import { Screen } from '@/components/Screen';
import { Button, Card, Field, H1, Txt } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { useT } from '@/i18n';
import { useApp } from '@/store/AppStore';
import { useSync } from '@/sync/SyncProvider';

const onlyDigits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

/** New child profile: name, school details, date of birth and a 4-digit PIN. */
export default function SignUp() {
  const { t } = useT();
  const { createChild } = useApp();
  const sync = useSync();
  const [f, setF] = useState({ firstName: '', lastName: '', studentId: '', className: '', pin: '', confirm: '', gender: '' as any });
  const [dob, setDob] = useState({ d: '', m: '', y: '' });
  const [err, setErr] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    setTried(true);
    setErr('');
    if (!f.firstName.trim() || !toIso(dob) || !f.pin || !f.confirm) return setErr(t('errRequired'));
    if (!/^\d{4}$/.test(f.pin)) return setErr(t('errPin'));
    if (f.pin !== f.confirm) return setErr(t('errPinMatch'));
    setBusy(true);
    await createChild({
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      studentId: f.studentId.trim(),
      className: f.className.trim(),
      birthday: toIso(dob),
      gender: f.gender,
      pin: f.pin,
    });
    setBusy(false);
    sync.syncNow();
    router.dismissTo('/home');
  };

  const miss = (v: string) => tried && !v.trim();

  return (
    <Screen back>
      <View style={{ alignItems: 'center' }}>
        <Card style={{ width: 900, maxWidth: '100%', gap: 14 }} pad={30}>
          <H1 style={{ fontSize: 32, lineHeight: 38 }}>{t('createProfile')}</H1>
          <View style={{ flexDirection: 'row', gap: 20 }}>
            <Field style={{ flex: 1 }} label={t('firstName')} value={f.firstName} onChangeText={set('firstName')} error={miss(f.firstName)} />
            <Field style={{ flex: 1 }} label={t('lastName')} value={f.lastName} onChangeText={set('lastName')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 20 }}>
            <Field style={{ flex: 1 }} label={t('studentId')} value={f.studentId} onChangeText={set('studentId')} autoCapitalize="characters" />
            <Field style={{ flex: 1 }} label={t('className')} value={f.className} onChangeText={set('className')} autoCapitalize="characters" />
          </View>
          <View style={{ flexDirection: 'row', gap: 20, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 320, gap: 6 }}>
              <DateFields value={dob} onChange={setDob} error={tried && !toIso(dob)} />
              <Txt style={{ color: tried && !toIso(dob) ? C.coral : C.textMute, fontSize: 13 }}>{t('dobForPin')}</Txt>
            </View>
            <View style={{ flex: 1, minWidth: 320 }}>
              <GenderPicker value={f.gender} onChange={set('gender')} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 20 }}>
            <Field
              style={{ flex: 1 }}
              label={t('pinLabel')}
              value={f.pin}
              onChangeText={(v) => set('pin')(onlyDigits(v))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              error={miss(f.pin)}
            />
            <Field
              style={{ flex: 1 }}
              label={t('confirmPin')}
              value={f.confirm}
              onChangeText={(v) => set('confirm')(onlyDigits(v))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              error={miss(f.confirm)}
              onSubmitEditing={submit}
            />
          </View>
          <View style={{ alignItems: 'flex-end', gap: 8 }}>
            {!!err && <Txt style={{ color: C.coral, fontFamily: F.semibold }}>{err}</Txt>}
            <Button title={t('create')} icon="arrow" onPress={submit} loading={busy} />
          </View>
        </Card>
      </View>
    </Screen>
  );
}
