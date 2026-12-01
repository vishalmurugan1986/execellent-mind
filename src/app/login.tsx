import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Body, Button, Card, Field, H1, Txt } from '@/components/ui';
import { C, F, R } from '@/constants/theme';
import { useT } from '@/i18n';
import { useApp, User } from '@/store/AppStore';

const AVATAR_COLORS = ['#6C47FF', '#0BA59A', '#FF9F1C', '#F2456B', '#3E8EF7', '#B04FD8', '#1FAE5B', '#E0679A'];
const colorOf = (key: string) => {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};
const fullName = (u: User) => `${u.firstName} ${u.lastName}`.trim();

const MAX_TRIES = 5;
const LOCK_SECONDS = 30;

/** "Who is playing?": each child taps their name, then types their 4-digit PIN. */
export default function Login() {
  const { t } = useT();
  const { profiles } = useApp();
  const [chosen, setChosen] = useState<User | null>(null);
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? profiles.filter((p) => fullName(p).toLowerCase().includes(s) || (p.studentId ?? '').toLowerCase().includes(s)) : profiles;
  }, [profiles, q]);

  if (chosen) return <PinStep user={chosen} onBack={() => setChosen(null)} />;

  return (
    <Screen back>
      <View style={{ gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <View style={{ gap: 4 }}>
            <H1>{t('whoIsPlaying')}</H1>
            <Body>{t('whoIsPlayingBody')}</Body>
          </View>
          {profiles.length > 8 && <Field label="" placeholder={t('searchName')} value={q} onChangeText={setQ} style={{ width: 320 }} />}
        </View>

        {profiles.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 16 }} pad={40}>
            <Body>{t('noProfiles')}</Body>
            <Button title={t('createProfile')} icon="arrow" onPress={() => router.replace('/signup')} />
          </Card>
        ) : (
          <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, paddingBottom: 24 }}>
            {list.map((p) => (
              <Pressable
                key={p.email}
                onPress={() => setChosen(p)}
                accessibilityRole="button"
                accessibilityLabel={fullName(p)}
                style={({ pressed }) => ({
                  width: 200,
                  alignItems: 'center',
                  gap: 10,
                  paddingVertical: 22,
                  paddingHorizontal: 12,
                  borderRadius: R.lg,
                  backgroundColor: C.surface,
                  borderWidth: 1.5,
                  borderColor: pressed ? C.focus : C.line,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                })}>
                <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: colorOf(p.email), alignItems: 'center', justifyContent: 'center' }}>
                  <Txt style={{ color: '#fff', fontFamily: F.black, fontSize: 34 }}>{(p.firstName[0] ?? '?').toUpperCase()}</Txt>
                </View>
                <Txt numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 19 }}>
                  {p.firstName}
                </Txt>
                <Txt numberOfLines={1} style={{ color: C.textMute, fontSize: 14 }}>
                  {[p.lastName, p.className].filter(Boolean).join(' · ') || ' '}
                </Txt>
              </Pressable>
            ))}
            <Pressable
              onPress={() => router.push('/signup')}
              accessibilityRole="button"
              style={{ width: 200, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 22, borderRadius: R.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line }}>
              <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
                <Txt style={{ color: C.focus, fontFamily: F.black, fontSize: 38 }}>+</Txt>
              </View>
              <Txt style={{ fontFamily: F.bold, fontSize: 16, color: C.focus, textAlign: 'center' }}>{t('createProfile')}</Txt>
            </Pressable>
          </ScrollView>
        )}
      </View>
    </Screen>
  );
}

function PinStep({ user, onBack }: { user: User; onBack: () => void }) {
  const { t } = useT();
  const { signInProfile } = useApp();
  const [pin, setPin] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [tries, setTries] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const locked = lockedUntil > now;

  useEffect(() => {
    if (!locked) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [locked]);

  const attempt = async (secret: string) => {
    if (await signInProfile(user.email, secret)) return router.dismissTo('/home');
    const n = tries + 1;
    setTries(n);
    setPin('');
    setPw('');
    if (n >= MAX_TRIES) {
      setTries(0);
      setLockedUntil(Date.now() + LOCK_SECONDS * 1000);
      setNow(Date.now());
      setErr('');
    } else setErr(user.pin ? t('wrongPin') : t('wrongPassword'));
  };

  const press = (d: string) => {
    if (locked) return;
    setErr('');
    if (d === 'del') return setPin((p) => p.slice(0, -1));
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) attempt(next);
  };

  const name = user.firstName || fullName(user);
  const message = locked ? t('pinLocked', { n: Math.ceil((lockedUntil - now) / 1000) }) : err;

  return (
    <Screen back>
      <View style={{ alignItems: 'center' }}>
        <Card style={{ width: 520, maxWidth: '100%', gap: 18, alignItems: 'center' }} pad={34}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colorOf(user.email), alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ color: '#fff', fontFamily: F.black, fontSize: 38 }}>{(user.firstName[0] ?? '?').toUpperCase()}</Txt>
          </View>
          <H1 style={{ fontSize: 30, lineHeight: 36, textAlign: 'center' }}>{user.pin ? t('pinFor', { name }) : t('passwordFor', { name })}</H1>

          {user.pin ? (
            <>
              <View style={{ flexDirection: 'row', gap: 18, marginVertical: 6 }} accessibilityLabel={`${pin.length} of 4`}>
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2.5, borderColor: err ? C.coral : C.focus, backgroundColor: i < pin.length ? (err ? C.coral : C.focus) : 'transparent' }}
                  />
                ))}
              </View>
              <View style={{ width: 300, flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center', opacity: locked ? 0.4 : 1 }}>
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) =>
                  k === '' ? (
                    <View key={i} style={{ width: 82, height: 72 }} />
                  ) : (
                    <Pressable
                      key={i}
                      disabled={locked}
                      onPress={() => press(k)}
                      accessibilityRole="button"
                      accessibilityLabel={k === 'del' ? 'Delete' : k}
                      style={({ pressed }) => ({
                        width: 82,
                        height: 72,
                        borderRadius: R.md,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: pressed ? C.focus + '22' : C.card,
                        borderWidth: 1,
                        borderColor: C.line,
                      })}>
                      {k === 'del' ? <Icon name="back" color={C.textDim} size={26} /> : <Txt style={{ fontFamily: F.bold, fontSize: 30 }}>{k}</Txt>}
                    </Pressable>
                  ),
                )}
              </View>
            </>
          ) : (
            <View style={{ alignSelf: 'stretch', gap: 14 }}>
              <Field label={t('password')} value={pw} onChangeText={setPw} secureTextEntry autoFocus editable={!locked} onSubmitEditing={() => pw && attempt(pw)} />
              <Button title={t('signIn')} onPress={() => pw && !locked && attempt(pw)} />
            </View>
          )}

          <Txt style={{ minHeight: 22, color: C.coral, fontFamily: F.semibold, textAlign: 'center' }}>{message}</Txt>

          <View style={{ flexDirection: 'row', gap: 26, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Pressable onPress={() => router.push(`/forgot?u=${encodeURIComponent(user.email)}`)} hitSlop={8}>
              <Txt style={{ color: C.calm, fontFamily: F.semibold }}>{t('forgotPin')}</Txt>
            </Pressable>
            <Pressable onPress={onBack} hitSlop={8}>
              <Txt style={{ color: C.textDim, fontFamily: F.semibold }}>{t('otherProfile')}</Txt>
            </Pressable>
          </View>
        </Card>
      </View>
    </Screen>
  );
}
