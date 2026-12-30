import React, { useState } from 'react';
import { Asset } from 'react-native-image-picker';
import { AppButton, DocUploadSheet, SectionCard, StatusChip } from '../../../common/components';
import { StatusChipProps } from '../../../common/components/StatusChip';
import { getLocation } from '../../../common/utils/location';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { documentGiven, documentLine, fileProblem } from '../../../reduxSaga/Helper/common/documentHelper';
import { documentSource, toUploadFile } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { CustomerDocument, CustomerFile, DocumentStatus, DocumentType } from '../../../reduxSaga/TypeRequest/onboarding';
import { useApiError, useOnboarding } from '../Onboarding/useOnboarding';
import DocRow from './DocRow';
import { CATEGORY_ICON } from './const';

const CHIP: Record<Exclude<DocumentStatus, 'missing'>, StatusChipProps> = {
  uploaded: { label: 'Uploaded', tone: 'success', icon: 'check' },
  accepted: { label: 'Accepted', tone: 'success', icon: 'shieldCheck' },
  rejected: { label: 'Rejected', tone: 'danger', icon: 'xCircle' },
  expired: { label: 'Too old', tone: 'warning', icon: 'clock' },
};

interface Props {
  customerId: number;
  /** The list as the server sent it: file.documents (OTHER_KYC) or the scheme's documents (LOAN_APPLICATION). */
  documents: CustomerDocument[];
  /** The application is with the credit team: view only. */
  readOnly?: boolean;
  /** After every upload / remove, done or refused: read the screen's own data again (19). */
  onChanged?: (file: CustomerFile | null) => void;
}

/**
 * The document list of OTHER_KYC and LOAN_APPLICATION (15): drawn exactly as the server lists it. Each status has its own
 * line and buttons; a file is checked against the document's formats and size, and a geoTagged one is taken live with the GPS.
 */
const DocumentList: React.FC<Props> = ({ customerId, documents, readOnly, onChanged }) => {
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, call } = useOnboarding();
  const [openType, setOpenType] = useState<DocumentType | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  // Uploads finished on this phone show the local photo at once (no second download).
  const [localUris, setLocalUris] = useState<Partial<Record<DocumentType, string>>>({});

  const doc = documents.find(d => d.type === openType);
  const busy = locating || call('uploadDocument').loading;
  const given = documents.filter(documentGiven).length;

  const open = (type: DocumentType) => {
    setOpenType(type);
    setSheetOpen(true);
  };
  const refused = (e: ApiError) => {
    onApiError(e);
    onChanged?.(null);
  };

  const upload = async (d: CustomerDocument, uri: string, asset: Asset) => {
    const problem = fileProblem(asset, d);
    if (problem) return toast.show(problem, { tone: 'danger' });
    let spot: { latitude?: number; longitude?: number } = {};
    if (d.geoTagged) {
      setLocating(true);
      try {
        const { latitude, longitude } = await getLocation();
        spot = { latitude, longitude };
      } catch (e) {
        return toast.show((e as Error).message, { tone: 'danger' });
      } finally {
        setLocating(false);
      }
    }
    dispatch(onboardingRequests.uploadDocument({ type: d.type, file: toUploadFile(asset, `${d.type}.jpg`), ...spot }, {
      onSuccess: file => {
        setLocalUris(u => ({ ...u, [d.type]: uri }));
        toast.show(`${d.name} uploaded`);
        onChanged?.(file);
      },
      onError: refused,
    }));
  };

  const remove = (d: CustomerDocument) =>
    dispatch(onboardingRequests.deleteDocument(d.type, {
      onSuccess: file => {
        setLocalUris(u => ({ ...u, [d.type]: undefined }));
        toast.show(`${d.name} removed`, { tone: 'info' });
        onChanged?.(file);
      },
      onError: refused,
    }));

  return (
    <>
      <SectionCard title="Documents" icon="folder" titleStyle="bold" flush meta={`${given} of ${documents.length} uploaded`}>
        {documents.map((d, i) => {
          const done = documentGiven(d);
          // A PDF has no thumbnail: the icon stays.
          const photo = done && d.mimeType !== 'application/pdf';
          return (
            <DocRow
              key={d.type}
              divided={i > 0}
              icon={CATEGORY_ICON[d.category ?? ''] ?? 'file'}
              name={d.name}
              required={d.required}
              meta={documentLine(d)}
              metaTone={d.status === 'rejected' || d.status === 'expired' ? 'danger' : undefined}
              uri={photo ? localUris[d.type] : undefined}
              source={photo && !localUris[d.type] ? documentSource(customerId, d.type) : undefined}
              chip={d.status === 'missing' ? undefined : <StatusChip size="sm" {...CHIP[d.status]} />}
              onReplace={done && !readOnly ? () => open(d.type) : undefined}
              // A reviewed copy stays on record: only one nobody looked at can be removed.
              onRemove={d.status === 'uploaded' && !readOnly ? () => remove(d) : undefined}
              action={
                !done && !readOnly ? (
                  <AppButton title="Upload" icon="upload" variant="secondary" size="sm" loading={busy && openType === d.type} disabled={busy} onPress={() => open(d.type)} />
                ) : undefined
              }
            />
          );
        })}
      </SectionCard>
      <DocUploadSheet
        visible={sheetOpen && !!doc}
        onClose={() => setSheetOpen(false)}
        docName={doc?.name ?? ''}
        cameraOnly={doc?.geoTagged}
        pdf={!!doc?.formats?.some(f => f.toUpperCase() === 'PDF')}
        onPicked={(uri, asset) => doc && upload(doc, uri, asset)}
        onRemove={doc?.status === 'uploaded' ? () => remove(doc) : undefined}
      />
    </>
  );
};

export default DocumentList;
