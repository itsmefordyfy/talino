import * as Print from 'expo-print';
import { Stack } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { LoadingState } from '@/components/ui/state-view';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useDbMutation } from '@/db/use-db-mutation';
import { useDbQuery } from '@/db/use-db-query';
import { CAREER_COURSES, getCourse, useLearning } from '@/features/courses';
import { learnerNameChanged, selectLearnerName } from '@/features/settings/settings-slice';
import { useLocalized } from '@/hooks/use-strings';
import { track } from '@/lib/analytics';
import { formatDate } from '@/lib/dates';
import { reportError } from '@/lib/monitoring';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { CertificateCard } from '../components/certificate-card';
import { ensureCertificate, readCertificates } from '../api/repo';
import { certificateHtml } from '../lib/certificate-html';
import { JOURNEY_CERTIFICATE_ID } from '../lib/journey-certificate';
import { certificateStrings } from '../strings';
import { VerificationCard } from '../components/verification-card';
import { useCertificateImage } from '../hooks/use-certificate-image';
import { useCertificateVerification } from '../hooks/use-certificate-verification';
import { verificationStrings } from '../verification-strings';
import { JourneyCertificateScreen } from './journey-certificate-screen';

export const MASTER_COURSE_ID = 'master';

/** The certificate for an id: the AI Expert Engineer certificate (the whole journey) has its own screen and design; every other is a course's. */
export function CertificateScreen({ courseId }: { courseId: string }) {
  return courseId === JOURNEY_CERTIFICATE_ID ? <JourneyCertificateScreen /> : <CourseCertificateScreen courseId={courseId} />;
}

/** A course's certificate (or Talino Master): earned on the phone, downloaded as a PDF or a PNG (owner, 2026-11-30: no Add to LinkedIn), with a verification link once the server has recorded it (owner, 2026-11-30; it was removed 2026-11-15). */
function CourseCertificateScreen({ courseId }: { courseId: string }) {
  const strings = useLocalized(certificateStrings);
  const text = useLocalized(verificationStrings);
  const dispatch = useAppDispatch();
  const learnerName = useAppSelector(selectLearnerName);
  const learning = useLearning();
  const certificates = useDbQuery(['certificates'], readCertificates);
  const ensure = useDbMutation((db, input: { courseId: string; name: string }) => ensureCertificate(db, input.courseId, input.name));
  const [nameDraft, setNameDraft] = useState(learnerName);
  const [notice, setNotice] = useState<{ tone: 'warning'; text: string } | null>(null);
  const master = courseId === MASTER_COURSE_ID;
  const course = master ? null : getCourse(courseId);
  const title = master ? strings.master : (course?.title ?? '');
  const [cardRef, shareImage] = useCertificateImage(title);
  const complete = master ? CAREER_COURSES.every((career) => learning.progressFor(career.id)?.complete) : !!learning.progressFor(courseId)?.complete;
  const row = certificates.data?.find((entry) => entry.course_id === courseId) ?? null;
  const ready = complete && learnerName.length >= 2;

  useEffect(() => {
    if (ready && certificates.data && !row) ensure.mutate({ courseId, name: learnerName }, { onSuccess: () => track('certificate_earned', { kind: 'course' }) });
  }, [ready, certificates.data, row, courseId, learnerName, ensure]);

  const verification = useCertificateVerification({ courseId, kind: master ? 'master' : 'course', row, learnerName, ready });

  if (learning.isPending || certificates.isPending) return <LoadingState />;
  if (!master && !course) return <EmptyState icon="workspace_premium" title={strings.notYet} />;

  if (!complete) {
    return (
      <Screen>
        <Stack.Screen options={{ title: strings.title }} />
        <EmptyState icon="workspace_premium" title={strings.notYet} message={strings.notYetBody} />
      </Screen>
    );
  }

  if (learnerName.length < 2) {
    return (
      <Screen footer={<Button title={strings.saveName} onPress={() => dispatch(learnerNameChanged(nameDraft))} disabled={nameDraft.trim().length < 2} />}>
        <Stack.Screen options={{ title: strings.title }} />
        <Notice tone="info" message={strings.nameNeeded} />
        <TextField label={strings.nameLabel} value={nameDraft} onChangeText={setNameDraft} placeholder={strings.namePlaceholder} autoCapitalize="words" />
      </Screen>
    );
  }

  const issued = formatDate((row?.issued_at ?? new Date().toISOString()).slice(0, 10), { month: 'long' });

  const sharePdf = async () => {
    try {
      const { uri } = await Print.printToFileAsync({ html: certificateHtml({ learnerName, courseTitle: title, issued, master, number: verification.number }), width: 842, height: 595 });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
    } catch (error) {
      reportError(error, 'certificates', { step: 'pdf' });
      setNotice({ tone: 'warning', text: strings.shareFailed });
    }
  };

  const sharePng = async () => {
    if (!(await shareImage())) setNotice({ tone: 'warning', text: text.pngFailed });
  };

  return (
    <Screen
      footer={
        <View style={styles.actions}>
          <Button title={text.downloadPdf} icon="picture_as_pdf" onPress={() => void sharePdf()} />
          <Button title={text.downloadPng} icon="image" variant="secondary" onPress={() => void sharePng()} />
        </View>
      }>
      <Stack.Screen options={{ title: strings.title }} />
      <View ref={cardRef} collapsable={false}>
        <CertificateCard learnerName={learnerName} courseTitle={title} master={master} issued={issued} number={verification.number} />
      </View>
      {notice && <Notice tone={notice.tone} message={notice.text} />}
      {verification.show && <VerificationCard url={verification.url} sample={verification.sample} pending={verification.pending} problem={verification.problem} onRetry={verification.retry} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.two,
  },
});
