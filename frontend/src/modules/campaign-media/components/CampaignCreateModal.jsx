import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Modal,
  Button,
  TextInput,
  IconPlay,
  IconFilter,
  IconShieldCheck,
  IconAlertCircle,
  IconCheck,
  IconSparkles,
  IconWallet,
} from '@/shared/ui';
import { createCampaignApi, uploadCampaignMediaApi } from '../api/campaignApi';
import CampaignCheckoutActions from './CampaignCheckoutActions';
import { ManualBankProofFields } from './ManualBankProofFields';
import { useTranslation } from '@/shared/i18n';
import {
  extractApiErrorMessage,
  extractApiFieldErrors,
  formatETB,
  formatFileSize,
  validateCampaignVideoFile,
} from '@/shared/utils';
import { useToast } from '@/shared/hooks';

const ETHIOPIAN_CITIES = [
  'Addis Ababa',
  'Hawassa',
  'Adama',
  'Dire Dawa',
  'Bahir Dar',
  'Mekelle',
  'Gondar',
  'Jimma',
];

const QUIZ_LETTERS = ['A', 'B', 'C', 'D'];

function probeVideoMetadataDuration(src, onCleanup = null, timeoutMs = 5000) {
  if (typeof document === 'undefined' || !src) {
    onCleanup?.();
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';

    let settled = false;
    const finish = (secs) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      videoEl.onloadedmetadata = null;
      videoEl.onerror = null;
      videoEl.removeAttribute('src');
      videoEl.load();
      onCleanup?.();
      resolve(secs);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);

    videoEl.onloadedmetadata = () => {
      const raw = Number(videoEl.duration);
      if (Number.isFinite(raw) && raw > 0) {
        finish(Math.max(5, Math.min(300, Math.floor(raw))));
      } else {
        finish(null);
      }
    };

    videoEl.onerror = () => finish(null);
    videoEl.src = src;
  });
}

function probeVideoFileDuration(file) {
  if (typeof URL === 'undefined' || !file) {
    return Promise.resolve(null);
  }
  const objectUrl = URL.createObjectURL(file);
  return probeVideoMetadataDuration(objectUrl, () => URL.revokeObjectURL(objectUrl));
}

function probeVideoUrlDuration(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return Promise.resolve(null);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return Promise.resolve(null);
  } catch {
    return Promise.resolve(null);
  }
  return probeVideoMetadataDuration(trimmed, null, 7000);
}

export default function CampaignCreateModal({
  isOpen,
  onClose,
  onSuccess,
  onCreate, // backward-compatibility
  loading = false,
  advertiserVerified = false,
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t, lang } = useTranslation();

  // Wizard Phase: 'form' | 'funding' | 'live'
  const [modalPhase, setModalPhase] = useState('form');

  // Form Tabs: 'general' | 'targeting' | 'quiz'
  const [activeTab, setActiveTab] = useState('general');

  // Form fields
  const [title, setTitle] = useState('');
  const [videoSourceMode, setVideoSourceMode] = useState('url'); // 'url' | 'upload'
  const videoInputRef = useRef(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadedMedia, setUploadedMedia] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [videoError, setVideoError] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(30);
  const [detectedDuration, setDetectedDuration] = useState(null);
  const [budget, setBudget] = useState('500');
  const [rewardPerView, setRewardPerView] = useState('2.50');
  const [paymentMethod, setPaymentMethod] = useState('chapa');
  const [bankProvider, setBankProvider] = useState('cbe');
  const [bankReference, setBankReference] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [completedAt, setCompletedAt] = useState('');

  // Demographic & Geo Targeting
  const [targetCities, setTargetCities] = useState([]);
  const [targetGender, setTargetGender] = useState('all'); // 'all', 'male', 'female'
  const [minAge, setMinAge] = useState('18');
  const [maxAge, setMaxAge] = useState('65');

  // Anti-Cheat Quiz Builder
  const [enableCustomQuiz, setEnableCustomQuiz] = useState(false);
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizOptionA, setQuizOptionA] = useState('');
  const [quizOptionB, setQuizOptionB] = useState('');
  const [quizOptionC, setQuizOptionC] = useState('');
  const [quizOptionD, setQuizOptionD] = useState('');
  const [quizCorrectOption, setQuizCorrectOption] = useState('A');

  // Created campaign and deposit data
  const [createdData, setCreatedData] = useState(null);
  const [activatedOutcome, setActivatedOutcome] = useState('live');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  // Probe remote MP4/WebM metadata so external short clips never keep a mismatched 30s watch target
  useEffect(() => {
    if (!isOpen || videoSourceMode !== 'url') return;

    const trimmed = videoUrl.trim();
    if (!trimmed) {
      setDetectedDuration(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      probeVideoUrlDuration(trimmed).then((secs) => {
        if (cancelled) return;
        setDetectedDuration(secs);
        if (secs) {
          setDurationSeconds((prev) => (Number(prev) > secs ? secs : prev));
        }
      });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, videoSourceMode, videoUrl]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const resetForm = () => {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    if (videoInputRef.current) {
      videoInputRef.current.value = '';
    }
    setModalPhase('form');
    setActiveTab('general');
    setTitle('');
    setVideoSourceMode('url');
    setVideoUrl('');
    setUploadedMedia(null);
    setVideoPreviewUrl('');
    setVideoError('');
    setUploadingMedia(false);
    setUploadProgress(0);
    setDurationSeconds(30);
    setDetectedDuration(null);
    setBudget('500');
    setRewardPerView('2.50');
    setPaymentMethod('chapa');
    setBankProvider('cbe');
    setBankReference('');
    setProofNote('');
    setStartedAt('');
    setCompletedAt('');
    setTargetCities([]);
    setTargetGender('all');
    setMinAge('18');
    setMaxAge('65');
    setEnableCustomQuiz(false);
    setQuizQuestion('');
    setQuizOptionA('');
    setQuizOptionB('');
    setQuizOptionC('');
    setQuizOptionD('');
    setQuizCorrectOption('A');
    setCreatedData(null);
    setActivatedOutcome('live');
    setFormError('');
  };

  const handleClose = () => {
    if (modalPhase === 'live' && createdData?.data) {
      onSuccess?.(createdData.data);
    }
    resetForm();
    onClose();
  };

  const toggleCity = (city) => {
    setTargetCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  const clearUploadedVideo = () => {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    if (videoInputRef.current) {
      videoInputRef.current.value = '';
    }
    setUploadedMedia(null);
    setVideoPreviewUrl('');
    setVideoError('');
    setDetectedDuration(null);
    setUploadProgress(0);
  };

  const handleVideoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormError('');
    setVideoError('');

    const fileCheck = validateCampaignVideoFile(file);
    if (!fileCheck.ok) {
      const msg =
        fileCheck.errorType === 'size'
          ? t('advertiser.videoFileTooLargeErr', { size: formatFileSize(file.size) })
          : t('advertiser.videoFileTypeErr');
      setUploadedMedia(null);
      setVideoError(msg);
      e.target.value = '';
      showToast(msg, 'error');
      return;
    }

    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    const localPreviewUrl = typeof URL !== 'undefined' ? URL.createObjectURL(file) : '';
    setVideoPreviewUrl(localPreviewUrl);
    setUploadingMedia(true);
    setUploadProgress(0);

    probeVideoFileDuration(file).then((secs) => {
      if (secs) {
        setDetectedDuration(secs);
        setDurationSeconds(secs);
      }
    });

    try {
      const res = await uploadCampaignMediaApi(file, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      });
      const data = res?.data || res;
      if (data?.media_path) {
        setUploadedMedia({
          media_path: data.media_path,
          filename: file.name,
          size_bytes: data.size_bytes || file.size,
        });
        setVideoError('');
        showToast(t('advertiser.videoUploadSuccess'), 'success');
      } else {
        throw new Error(t('advertiser.videoUploadErr'));
      }
    } catch (err) {
      setUploadedMedia(null);
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
      setVideoPreviewUrl('');
      const msg =
        err?.response?.status === 413
          ? t('advertiser.videoUploadServerLimitErr')
          : extractApiErrorMessage(err, t('advertiser.videoUploadErr'));
      setVideoError(msg);
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setUploadingMedia(false);
      if (videoInputRef.current) {
        videoInputRef.current.value = '';
      }
    }
  };

  const updateQuizOptionValue = (letter, nextVal) => {
    const setters = {
      A: setQuizOptionA,
      B: setQuizOptionB,
      C: setQuizOptionC,
      D: setQuizOptionD,
    };
    setters[letter]?.(nextVal);

    if (!nextVal.trim() && quizCorrectOption === letter) {
      const nextMap = {
        A: letter === 'A' ? nextVal : quizOptionA,
        B: letter === 'B' ? nextVal : quizOptionB,
        C: letter === 'C' ? nextVal : quizOptionC,
        D: letter === 'D' ? nextVal : quizOptionD,
      };
      const fallback = QUIZ_LETTERS.find((l) => nextMap[l]?.trim());
      if (fallback) {
        setQuizCorrectOption(fallback);
      }
    }
  };

  const handleAutofillSampleQuiz = () => {
    setEnableCustomQuiz(true);
    setQuizQuestion(
      lang === 'am' ? 'በማስታወቂያው ላይ የታየው ዋና የክፍያ አማራጭ ምንድን ነው?' : 'Which brand or offer was highlighted in the video?'
    );
    setQuizOptionA(title.trim() ? title.trim().slice(0, 48) : 'Gursha Bonus');
    setQuizOptionB('Standard Tariff');
    setQuizOptionC('Cash On Delivery Only');
    setQuizOptionD('');
    setQuizCorrectOption('A');
  };

  // Submit initial campaign draft
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (uploadingMedia) {
      setActiveTab('general');
      setFormError(t('advertiser.videoUploadingWaitErr'));
      return;
    }

    const hasMedia =
      videoSourceMode === 'upload'
        ? Boolean(uploadedMedia?.media_path)
        : Boolean(videoUrl.trim());

    if (!hasMedia) {
      setActiveTab('general');
      setFormError(t('advertiser.videoUploadMissingErr'));
      return;
    }

    if (!title.trim() || !budget || !rewardPerView) {
      setActiveTab('general');
      setFormError(
        lang === 'am' ? 'እባክዎ ሁሉንም አስፈላጊ የማስታወቂያ ሳጥኖች ይሙሉ።' : 'Please fill in all required campaign fields.'
      );
      return;
    }

    if (paymentMethod === 'manual_bank' && bankReference.trim().length < 6) {
      setActiveTab('general');
      setFormError(
        lang === 'am'
          ? 'ቢያንስ 6 ፊደላት/ቁጥሮች ያለው የባንክ ወይም የቴሌብር ማጣቀሻ ያስገቡ።'
          : 'Please enter a valid 6+ character bank or Telebirr transaction reference.'
      );
      return;
    }

    const parsedBudget = parseFloat(budget);
    const parsedReward = parseFloat(rewardPerView);

    if (isNaN(parsedBudget) || parsedBudget < 1) {
      setActiveTab('general');
      setFormError(
        lang === 'am' ? 'ጠቅላላ በጀት ቢያንስ 1 ብር መሆን አለበት።' : 'Total budget must be at least 1 ETB.'
      );
      return;
    }

    if (isNaN(parsedReward) || parsedReward < 0.1) {
      setActiveTab('general');
      setFormError(
        lang === 'am' ? 'የእይታ ክፍያ ቢያንስ 0.10 ብር መሆን አለበት።' : 'Reward per view must be at least 0.10 ETB.'
      );
      return;
    }

    if (parsedReward > parsedBudget) {
      setActiveTab('general');
      setFormError(
        lang === 'am' ? 'የአንድ እይታ ክፍያ ከጠቅላላ በጀት ሊበልጥ አይችልም።' : 'Reward per view cannot exceed total budget.'
      );
      return;
    }

    const parsedMinAge = parseInt(minAge, 10);
    const parsedMaxAge = parseInt(maxAge, 10);

    if (parsedMinAge < 18 || parsedMaxAge > 100 || parsedMinAge > parsedMaxAge) {
      setActiveTab('targeting');
      setFormError(
        lang === 'am'
          ? 'የተሳሳተ የዕድሜ ክልል፡ ዝቅተኛው ዕድሜ ቢያንስ 18 መሆን አለበት።'
          : 'Invalid age range: Min age must be at least 18 and cannot exceed Max age.'
      );
      return;
    }

    if (startedAt && completedAt && new Date(completedAt) <= new Date(startedAt)) {
      setActiveTab('general');
      setFormError(
        lang === 'am'
          ? 'የመጨረሻ ቀን ከመጀመሪያ ቀን በኋላ መሆን አለበት።'
          : 'Campaign end date must be after the start date.'
      );
      return;
    }

    const parsedDuration = parseInt(durationSeconds, 10);
    if (isNaN(parsedDuration) || parsedDuration < 5 || parsedDuration > 300) {
      setActiveTab('general');
      setFormError(
        lang === 'am'
          ? 'የቪዲዮ ርዝመት ከ5 እስከ 300 ሰከንድ መሆን አለበት።'
          : 'Target watch duration must be between 5 and 300 seconds.'
      );
      return;
    }

    // Align declared watch duration smoothly with probed media length when possible without blocking valid uploads
    const effectiveDuration =
      detectedDuration && detectedDuration >= 5 && parsedDuration > detectedDuration
        ? detectedDuration
        : parsedDuration;

    let payload = {
      title: title.trim(),
      ...(videoSourceMode === 'upload'
        ? { media_path: uploadedMedia?.media_path }
        : { video_url: videoUrl.trim() }),
      duration_seconds: effectiveDuration,
      budget: parsedBudget,
      reward_per_view: parsedReward,
      payment_method: paymentMethod,
      ...(paymentMethod === 'manual_bank'
        ? {
            bank_provider: bankProvider,
            bank_reference: bankReference.trim(),
            proof_note: proofNote.trim() || undefined,
          }
        : {}),
      target_cities: targetCities.length > 0 ? targetCities : null,
      target_genders: targetGender === 'all' ? null : [targetGender],
      min_age: parsedMinAge,
      max_age: parsedMaxAge,
      ...(startedAt ? { started_at: new Date(startedAt).toISOString() } : {}),
      ...(completedAt ? { completed_at: new Date(completedAt).toISOString() } : {}),
    };

    if (enableCustomQuiz) {
      if (!quizQuestion.trim() || !quizOptionA.trim() || !quizOptionB.trim()) {
        setActiveTab('quiz');
        setFormError(
          lang === 'am'
            ? 'እባክዎ ቢያንስ ጥያቄውን እና ምርጫ A እና B ያስገቡ።'
            : 'Please enter at least the question and Options A & B.'
        );
        return;
      }

      const options = [quizOptionA.trim(), quizOptionB.trim()];
      if (quizOptionC.trim()) options.push(quizOptionC.trim());
      if (quizOptionD.trim()) options.push(quizOptionD.trim());

      const uniqueLower = new Set(options.map((o) => o.toLowerCase()));
      if (uniqueLower.size !== options.length) {
        setActiveTab('quiz');
        setFormError(t('advertiser.quizDuplicateWarning'));
        return;
      }

      const correctMapping = {
        A: quizOptionA.trim(),
        B: quizOptionB.trim(),
        C: quizOptionC.trim(),
        D: quizOptionD.trim(),
      };

      const selectedAnswerText = correctMapping[quizCorrectOption];
      if (!selectedAnswerText) {
        setActiveTab('quiz');
        setFormError(
          lang === 'am'
            ? 'እባክዎ ጽሑፍ ያለበት ትክክለኛ ምርጫ ይምረጡ።'
            : 'Please select a valid option that has text for the correct answer.'
        );
        return;
      }

      payload = {
        ...payload,
        quiz_question: quizQuestion.trim(),
        quiz_options: options,
        quiz_correct_option: selectedAnswerText,
      };
    }

    // If external onCreate was provided without internal handling, call it
    if (onCreate && !onSuccess) {
      onCreate(payload);
      return;
    }

    // Execute campaign creation and move to Escrow Funding step
    setCreating(true);
    try {
      const res = await createCampaignApi(payload);
      setCreatedData(res);
      if (res?.verified_via_api) {
        const queued = Boolean(res?.queued_for_review) || res?.data?.status === 'pending_review';
        setActivatedOutcome(queued ? 'pending_review' : 'live');
        setModalPhase('live');
        onSuccess?.(res?.data);
        showToast(
          queued ? t('advertiser.pendingReviewModalTitle') : t('advertiser.bankAutoVerifiedToast'),
          queued ? 'info' : 'success'
        );
      } else {
        setModalPhase('funding');
        if (res?.requires_manual_approval) {
          onSuccess?.(res?.data);
        }
        showToast(
          res?.requires_manual_approval
            ? lang === 'am'
              ? 'ማስታወቂያ ተፈጥሯል! የባንክ ማስረጃው በአስተዳዳሪ እየተረጋገጠ ነው።'
              : 'Campaign drafted! Bank transfer proof is awaiting admin review.'
            : lang === 'am'
            ? 'ማስታወቂያው በረቂቅ ተመዝግቧል! ለማንቃት የዋስትና በጀቱን ይሙሉ።'
            : 'Campaign drafted! Fund the escrow pool to activate.',
          'info'
        );
      }
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.error('Failed to create campaign:', err);
      }
      const fieldErrs = extractApiFieldErrors(err);
      const errKeys = Object.keys(fieldErrs);
      if (errKeys.some((k) => k.startsWith('quiz_'))) {
        setActiveTab('quiz');
      } else if (errKeys.some((k) => k.startsWith('target_') || k === 'min_age' || k === 'max_age')) {
        setActiveTab('targeting');
      } else if (errKeys.length > 0) {
        setActiveTab('general');
      }
      setFormError(
        extractApiErrorMessage(
          err,
          lang === 'am' ? 'ማስታወቂያ መፍጠር አልተቻለም።' : 'Failed to create campaign.'
        )
      );
    } finally {
      setCreating(false);
    }
  };

  const handleCampaignActivated = (verifyResponse) => {
    const queued =
      Boolean(verifyResponse?.queued_for_review) || verifyResponse?.data?.status === 'pending_review';
    setActivatedOutcome(queued ? 'pending_review' : 'live');
    setModalPhase('live');
    showToast(
      queued
        ? t('advertiser.pendingReviewModalTitle')
        : lang === 'am'
        ? 'የዋስትና በጀቱ ተሞልቶ ማስታወቂያው ነቅቷል! አሁን በተልዕኮ ገጹ ይታያል።'
        : 'Escrow funded & campaign activated! Now live in feed.',
      queued ? 'info' : 'success'
    );
    onSuccess?.(verifyResponse?.data || createdData?.data);
  };

  const parsedBudget = parseFloat(budget) || 0;
  const parsedReward = parseFloat(rewardPerView) || 1;
  const estimatedViews = parsedReward > 0 ? Math.floor(parsedBudget / parsedReward) : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="max-w-2xl"
      title={
        modalPhase === 'form'
          ? t('advertiser.createCampaignModal')
          : modalPhase === 'funding'
          ? lang === 'am'
            ? 'የማስታወቂያ የዋስትና በጀት ይሙሉ'
            : 'Fund Campaign Escrow Pool'
          : activatedOutcome === 'pending_review'
          ? t('advertiser.pendingReviewModalTitle')
          : lang === 'am'
          ? 'ማስታወቂያው ነቅቷል እና በቀጥታ እየታየ ነው'
          : 'Campaign Activated & Live'
      }
    >
      {/* ========================================================
          PHASE 1: CAMPAIGN CONFIGURATION FORM
          ======================================================== */}
      {modalPhase === 'form' && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {formError && (
            <div className="p-3 bg-red-950/60 text-red-400 rounded-xl text-xs font-semibold border border-red-800 flex items-center gap-2 animate-fade-in">
              <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Section Navigation Tabs */}
          <div className="flex border-b border-slate-800 gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`min-h-[40px] pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'general'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <IconPlay className="w-3.5 h-3.5 text-current" />
              <span>{t('advertiser.tabVideoBudget')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('targeting')}
              className={`min-h-[40px] pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'targeting'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <IconFilter className="w-3.5 h-3.5 text-current" />
              <span>{t('advertiser.tabTargeting')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`min-h-[40px] pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'quiz'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <IconShieldCheck className="w-3.5 h-3.5 text-current" />
              <span>{t('advertiser.tabQuiz')}</span>
              {enableCustomQuiz && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                  {t('advertiser.quizActiveBadge')}
                </span>
              )}
            </button>
          </div>

          {/* TAB 1: GENERAL VIDEO & BUDGET */}
          {activeTab === 'general' && (
            <div className="space-y-4 animate-fade-in">
              <TextInput
                label={lang === 'am' ? 'የማስታወቂያ ርዕስ' : 'Campaign Title'}
                placeholder={lang === 'am' ? 'ምሳሌ፡ የኢትዮጵያ አየር መንገድ ልዩ ቅናሽ' : 'e.g. Ethiopian Airlines Holiday Promo'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    {t('advertiser.videoSourceLabel')}
                  </label>
                  <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#09090b] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setVideoSourceMode('url');
                        setDetectedDuration(null);
                      }}
                      className={`px-2.5 py-1 rounded-md transition ${
                        videoSourceMode === 'url'
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t('advertiser.videoSourceUrl')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoSourceMode('upload')}
                      className={`px-2.5 py-1 rounded-md transition ${
                        videoSourceMode === 'upload'
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t('advertiser.videoSourceUpload')}
                    </button>
                  </div>
                </div>

                {videoSourceMode === 'url' ? (
                  <>
                    <TextInput
                      label={lang === 'am' ? 'የቪዲዮ አድራሻ (HLS / Cloudflare / MP4 URL)' : 'Video Stream URL (HLS / Cloudflare Stream / MP4)'}
                      placeholder="https://commondatastorage.googleapis.com/.../sample.mp4"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      type="url"
                      required
                    />
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-400 font-medium">
                        {lang === 'am' ? 'ፈጣን የሙከራ ቪዲዮዎች፡' : 'Quick Sample Videos:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrl(
                            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
                          );
                          setDurationSeconds(15);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {lang === 'am' ? 'ቴሌብር (15 ሰ)' : 'Telebirr Ad (15s)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrl(
                            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                          );
                          setDurationSeconds(60);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {lang === 'am' ? 'አየር መንገድ (60 ሰ)' : 'Airlines Ad (60s)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrl(
                            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'
                          );
                          setDurationSeconds(30);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {lang === 'am' ? 'ታክሲ (30 ሰ)' : 'Ride Hailing (30s)'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div
                    className={`p-3.5 rounded-xl bg-[#09090b] border border-dashed space-y-2.5 ${
                      videoError ? 'border-rose-500/60' : 'border-white/[0.15]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-white">{t('advertiser.uploadFilePrompt')}</p>
                        <p className="text-[11px] text-zinc-500">{t('advertiser.uploadFileHint')}</p>
                      </div>
                      <label className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer transition shrink-0">
                        {uploadingMedia ? `${uploadProgress}%` : t('advertiser.chooseVideoBtn')}
                        <input
                          ref={videoInputRef}
                          type="file"
                          accept="video/mp4,video/webm,.mp4,.webm"
                          onChange={handleVideoFileChange}
                          disabled={uploadingMedia}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {uploadingMedia && (
                      <div className="space-y-1">
                        <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-150"
                            style={{ width: `${Math.max(4, uploadProgress)}%` }}
                          />
                        </div>
                        <p className="text-[10px] font-mono text-zinc-400">
                          {uploadProgress}%
                        </p>
                      </div>
                    )}

                    {videoError && (
                      <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/35 text-[11px] text-rose-300 flex items-center gap-2">
                        <IconAlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{videoError}</span>
                      </div>
                    )}

                    {uploadedMedia?.media_path && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5 text-emerald-300">
                          <span className="truncate">{uploadedMedia.filename}</span>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span>{formatFileSize(uploadedMedia.size_bytes)}</span>
                            <button
                              type="button"
                              onClick={clearUploadedVideo}
                              className="text-zinc-300 hover:text-rose-300 underline"
                            >
                              {t('advertiser.videoClearBtn')}
                            </button>
                          </div>
                        </div>

                        {videoPreviewUrl && (
                          <video
                            controls
                            playsInline
                            preload="metadata"
                            src={videoPreviewUrl}
                            className="w-full max-h-44 rounded-lg border border-white/[0.08] bg-black object-contain"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    {lang === 'am' ? 'የቪዲዮ ርዝመት' : 'Target Watch Duration'}
                  </label>
                  {detectedDuration && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono font-semibold text-emerald-300">
                      {t('advertiser.detectedVideoLength', { sec: detectedDuration })}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[15, 30, 60].map((dur) => {
                    const exceeds = Boolean(detectedDuration && dur > detectedDuration);
                    return (
                      <button
                        key={dur}
                        type="button"
                        disabled={exceeds}
                        onClick={() => setDurationSeconds(dur)}
                        className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition disabled:opacity-40 disabled:cursor-not-allowed ${
                          Number(durationSeconds) === dur
                            ? 'border-emerald-500 bg-emerald-950/80 text-emerald-300 shadow-xs'
                            : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {dur} {lang === 'am' ? 'ሰከንድ' : 'Sec'}
                      </button>
                    );
                  })}

                  <div className="relative">
                    <input
                      type="number"
                      min={5}
                      max={detectedDuration || 300}
                      value={durationSeconds}
                      onChange={(e) => setDurationSeconds(e.target.value)}
                      aria-label={t('advertiser.customDurationLabel')}
                      placeholder={t('advertiser.customDurationLabel')}
                      className="w-full py-2 px-3 pr-9 text-xs font-mono font-bold rounded-xl border border-slate-800 bg-slate-950/80 text-white focus:outline-none focus:border-emerald-500"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400">
                      sec
                    </span>
                  </div>
                </div>

                {detectedDuration && ![15, 30, 60].includes(detectedDuration) && Number(durationSeconds) !== detectedDuration && (
                  <button
                    type="button"
                    onClick={() => setDurationSeconds(detectedDuration)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 transition"
                  >
                    <IconCheck className="w-3 h-3" />
                    <span>{t('advertiser.matchDetectedBtn', { sec: detectedDuration })}</span>
                  </button>
                )}

                {detectedDuration && Number(durationSeconds) > detectedDuration && (
                  <p className="text-[11px] text-amber-400 font-medium">
                    {t('advertiser.durationTooLongHint', { req: durationSeconds, actual: detectedDuration })}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  label={lang === 'am' ? `ጠቅላላ በጀት (${t('common.etb')})` : 'Total Budget (ETB)'}
                  placeholder="500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  type="number"
                  min="1"
                  step="1"
                  required
                />
                <TextInput
                  label={lang === 'am' ? `ክፍያ በአንድ እይታ (${t('common.etb')})` : 'Reward Per View (ETB)'}
                  placeholder="2.50"
                  value={rewardPerView}
                  onChange={(e) => setRewardPerView(e.target.value)}
                  type="number"
                  min="0.10"
                  step="0.05"
                  required
                />
              </div>

              {/* Payment Method Selector */}
              <div className="p-3.5 rounded-xl bg-[#09090b] border border-white/[0.08] space-y-2.5">
                <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                  {t('advertiser.paymentMethodLabel')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('chapa')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                      paymentMethod === 'chapa'
                        ? 'border-emerald-500 bg-emerald-950/70 text-emerald-300'
                        : 'border-white/[0.08] bg-black/40 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t('advertiser.paymentMethodChapa')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('manual_bank')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                      paymentMethod === 'manual_bank'
                        ? 'border-emerald-500 bg-emerald-950/70 text-emerald-300'
                        : 'border-white/[0.08] bg-black/40 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t('advertiser.paymentMethodManualBank')}
                  </button>
                </div>

                {paymentMethod === 'manual_bank' && (
                  <ManualBankProofFields
                    t={t}
                    bankProvider={bankProvider}
                    setBankProvider={setBankProvider}
                    bankReference={bankReference}
                    setBankReference={setBankReference}
                    proofNote={proofNote}
                    setProofNote={setProofNote}
                  />
                )}
              </div>

              {/* Optional Campaign Schedule Dates */}
              <div className="p-3.5 rounded-xl bg-[#09090b] border border-white/[0.08] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-zinc-200 block">
                      {t('advertiser.flightScheduleTitle')}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {t('advertiser.flightScheduleSub')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const end = new Date(now.getTime() + 7 * 86400000);
                        setStartedAt(now.toISOString().slice(0, 16));
                        setCompletedAt(end.toISOString().slice(0, 16));
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#111113] border border-white/[0.08] text-zinc-300 hover:text-white"
                    >
                      {lang === 'am' ? '+7 ቀን' : '+7 Days'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const end = new Date(now.getTime() + 30 * 86400000);
                        setStartedAt(now.toISOString().slice(0, 16));
                        setCompletedAt(end.toISOString().slice(0, 16));
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#111113] border border-white/[0.08] text-zinc-300 hover:text-white"
                    >
                      {lang === 'am' ? '+30 ቀን' : '+30 Days'}
                    </button>
                    {(startedAt || completedAt) && (
                      <button
                        type="button"
                        onClick={() => {
                          setStartedAt('');
                          setCompletedAt('');
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-mono text-zinc-500 hover:text-rose-400"
                      >
                        {lang === 'am' ? 'አጽዳ' : 'Clear'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label={t('advertiser.startDate')}
                    type="datetime-local"
                    value={startedAt}
                    onChange={(e) => setStartedAt(e.target.value)}
                  />
                  <TextInput
                    label={t('advertiser.endDate')}
                    type="datetime-local"
                    value={completedAt}
                    onChange={(e) => setCompletedAt(e.target.value)}
                  />
                </div>
              </div>

              {/* Estimated Reach Micro-Card */}
              <div className="p-3 bg-[#09090b] rounded-xl border border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-medium">{t('advertiser.estimatedReach')}</span>
                <span className="font-mono font-bold text-emerald-400">
                  {t('advertiser.verifiedViewsCount', { count: estimatedViews })}
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: TARGETING */}
          {activeTab === 'targeting' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  {lang === 'am' ? 'የኢትዮጵያ ከተሞችን ይምረጡ' : 'Target Ethiopian Cities'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {ETHIOPIAN_CITIES.map((city) => {
                    const isSelected = targetCities.includes(city);
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => toggleCity(city)}
                        className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border text-left transition truncate ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white'
                        }`}
                      >
                        {isSelected ? '✓ ' : ''}
                        {t(`common.cities.${city}`, city)}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  {lang === 'am'
                    ? 'በመላው ሀገሪቱ እንዲታይ ሁሉንም ባዶ ይተዉት።'
                    : 'Leave all unselected to target all nationwide viewers.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  {lang === 'am' ? 'የፆታ ምርጫ' : 'Target Gender'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'all', label: lang === 'am' ? 'ሁሉም ፆታ' : 'All Genders' },
                    { id: 'male', label: lang === 'am' ? 'ወንድ ብቻ' : 'Male Only' },
                    { id: 'female', label: lang === 'am' ? 'ሴት ብቻ' : 'Female Only' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setTargetGender(g.id)}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition ${
                        targetGender === g.id
                          ? 'border-emerald-500 bg-emerald-950/80 text-emerald-300 shadow-xs'
                          : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextInput
                  label={lang === 'am' ? 'ዝቅተኛ ዕድሜ (≥ 18)' : 'Min Age (≥ 18)'}
                  value={minAge}
                  onChange={(e) => setMinAge(e.target.value)}
                  type="number"
                  min="18"
                  max="100"
                />
                <TextInput
                  label={lang === 'am' ? 'ከፍተኛ ዕድሜ' : 'Max Age'}
                  value={maxAge}
                  onChange={(e) => setMaxAge(e.target.value)}
                  type="number"
                  min="18"
                  max="100"
                />
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOM ANTI-CHEAT QUIZ */}
          {activeTab === 'quiz' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-3.5 bg-emerald-950/40 rounded-xl border border-emerald-800/80 flex items-start gap-2.5">
                <IconShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-200">
                  <strong className="text-emerald-300">{t('quest.recallProof')}:</strong>{' '}
                  {lang === 'am'
                    ? 'ተመልካቾች ሽልማታቸውን ለመቀበል ቪዲዮው ሲያልቅ በ15 ሰከንድ ውስጥ ይህን ጥያቄ መመለስ አለባቸው።'
                    : 'Viewers must answer this question within 15 seconds of video completion to earn their ETB reward.'}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#09090b] border border-white/[0.08]">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-200">
                  <input
                    type="checkbox"
                    checked={enableCustomQuiz}
                    onChange={(e) => setEnableCustomQuiz(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span>
                    {lang === 'am' ? 'ብጁ የብራንድ ትውስታ ጥያቄ ጨምር' : 'Add custom brand recall question'}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleAutofillSampleQuiz}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-[11px] font-semibold text-emerald-300 transition"
                >
                  <IconSparkles className="w-3 h-3" />
                  <span>{t('advertiser.quizAutofillBtn')}</span>
                </button>
              </div>

              {enableCustomQuiz && (() => {
                const optionEntries = [
                  { letter: 'A', value: quizOptionA, placeholder: 'e.g. GURSHA2026', required: true },
                  { letter: 'B', value: quizOptionB, placeholder: 'e.g. FREEBIRR', required: true },
                  { letter: 'C', value: quizOptionC, placeholder: 'e.g. TELEBIRR50 (Optional)', required: false },
                  { letter: 'D', value: quizOptionD, placeholder: 'e.g. ETHIOPIA10 (Optional)', required: false },
                ];
                const nonEmptyNormalized = optionEntries
                  .map((o) => o.value.trim().toLowerCase())
                  .filter(Boolean);
                const hasDuplicates = new Set(nonEmptyNormalized).size !== nonEmptyNormalized.length;

                return (
                  <div className="space-y-4 pt-1">
                    <TextInput
                      label={lang === 'am' ? 'የትውስታ ጥያቄ' : 'Recall Question'}
                      placeholder={
                        lang === 'am'
                          ? 'ምሳሌ፡ በቪዲዮው መጨረሻ የታየው የቅናሽ ኮድ ምን ነበር?'
                          : 'e.g. What discount code was displayed at the end?'
                      }
                      value={quizQuestion}
                      onChange={(e) => setQuizQuestion(e.target.value)}
                      required={enableCustomQuiz}
                    />

                    {/* Unified Option Rows with Inline "Mark Correct" Answer Picker */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                        {lang === 'am' ? 'ምርጫዎች እና ትክክለኛው መልስ' : 'Answer Choices (Select the Right Answer Inline)'}
                      </label>

                      <div className="space-y-2">
                        {optionEntries.map((item) => {
                          const isSelected = quizCorrectOption === item.letter;
                          const hasText = Boolean(item.value.trim());

                          return (
                            <div
                              key={item.letter}
                              className={`flex flex-col sm:flex-row sm:items-center gap-2 p-2 rounded-xl border transition ${
                                isSelected
                                  ? 'bg-emerald-500/10 border-emerald-500/45'
                                  : 'bg-[#09090b] border-white/[0.08]'
                              }`}
                            >
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span
                                  className={`w-7 h-7 rounded-lg text-xs font-mono font-black flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'bg-white/[0.06] text-slate-300'
                                  }`}
                                >
                                  {item.letter}
                                </span>
                                <input
                                  type="text"
                                  value={item.value}
                                  onChange={(e) => updateQuizOptionValue(item.letter, e.target.value)}
                                  placeholder={item.placeholder}
                                  required={enableCustomQuiz && item.required}
                                  aria-label={`Option ${item.letter}`}
                                  className="w-full bg-transparent text-xs text-white placeholder-zinc-500 px-2 py-1.5 focus:outline-none"
                                />
                              </div>

                              <button
                                type="button"
                                disabled={!hasText}
                                onClick={() => setQuizCorrectOption(item.letter)}
                                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border transition shrink-0 disabled:opacity-35 disabled:cursor-not-allowed ${
                                  isSelected
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-xs'
                                    : 'bg-white/[0.05] text-slate-300 border-white/[0.1] hover:bg-emerald-500/15 hover:text-emerald-300 hover:border-emerald-500/30'
                                }`}
                              >
                                <IconCheck className="w-3.5 h-3.5" />
                                <span>
                                  {isSelected ? t('advertiser.quizCorrectSelected') : t('advertiser.quizMarkCorrect')}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {hasDuplicates && (
                        <p className="text-[11px] text-amber-400 font-medium flex items-center gap-1.5">
                          <IconAlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('advertiser.quizDuplicateWarning')}</span>
                        </p>
                      )}
                    </div>

                    {/* Live Viewer Quiz Preview */}
                    {(quizQuestion.trim() || optionEntries.some((o) => o.value.trim())) && (
                      <div className="p-3.5 rounded-xl bg-[#0c1018] border border-white/[0.08] space-y-2.5">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <span>{t('advertiser.quizPreviewTitle')}</span>
                          <span className="text-emerald-400 font-mono">15s Recall</span>
                        </div>
                        <p className="text-xs font-bold text-white">
                          {quizQuestion.trim() || (lang === 'am' ? 'ጥያቄዎ እዚህ ይታያል...' : 'Your question appears here...')}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {optionEntries
                            .filter((o) => o.value.trim())
                            .map((o) => {
                              const isRight = o.letter === quizCorrectOption;
                              return (
                                <div
                                  key={o.letter}
                                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                                    isRight
                                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 font-semibold'
                                      : 'bg-white/[0.03] border-white/[0.06] text-slate-300'
                                  }`}
                                >
                                  <span className="truncate">
                                    <strong className="font-mono mr-1.5">{o.letter}.</strong>
                                    {o.value.trim()}
                                  </span>
                                  {isRight && <IconCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800 gap-3">
            <Button type="button" variant="secondary" size="md" onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={creating || loading}
              disabled={creating || loading || uploadingMedia}
              className="font-bold shadow-xs"
            >
              {creating
                ? t('common.saving')
                : lang === 'am'
                ? 'ወደ የዋስትና ክፍያ ቀጥል →'
                : 'Continue to Escrow Funding →'}
            </Button>
          </div>
        </form>
      )}

      {/* ========================================================
          PHASE 2: ESCROW FUNDING CONFIRMATION
          ======================================================== */}
      {modalPhase === 'funding' && createdData && (
        <div className="space-y-5 animate-fade-in py-1">
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-lg bg-[#09090b] text-emerald-400 flex items-center justify-center text-xl mx-auto border border-emerald-500/35">
              <IconWallet className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="text-lg font-black text-white tracking-tight">
              {lang === 'am' ? 'የማስታወቂያ ዋስትና በጀት ያስገቡ' : 'Deposit Campaign Escrow Pool'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {lang === 'am'
                ? `ማስታወቂያ #${createdData?.data?.id || ''} በረቂቅ ተመዝግቧል። ስርጭቱን ለማስጀመር ክፍያውን ያረጋግጡ።`
                : `Campaign #${createdData?.data?.id || ''} has been created in Draft status. Complete escrow funding to activate viewer distribution.`}
            </p>
          </div>

          {/* Escrow Summary Box */}
          <div className="bg-[#09090b] rounded-lg border border-white/[0.08] p-4 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">{t('advertiser.campaignLabel')}</span>
              <span className="font-bold text-white truncate max-w-[200px]">
                {createdData?.data?.title || title}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">
                {lang === 'am' ? 'የዋስትና ተቀማጭ፡' : 'Escrow Deposit:'}
              </span>
              <span className="font-black text-emerald-400 text-sm font-mono">
                {formatETB(parsedBudget)}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">
                {lang === 'am' ? 'ክፍያ በተረጋገጠ እይታ፡' : 'Reward / Verified View:'}
              </span>
              <span className="font-bold text-slate-200">
                {formatETB(parsedReward)}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-t border-white/[0.08] pt-2">
              <span className="text-zinc-400 font-medium">{t('advertiser.estimatedReach')}</span>
              <span className="font-mono font-bold text-emerald-400">
                {t('advertiser.verifiedViewsCount', { count: estimatedViews })}
              </span>
            </div>
          </div>

          {/* Gateway Summary */}
          <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-zinc-400">
            <span className="text-zinc-200">{lang === 'am' ? 'ቴሌብር' : 'Telebirr'}</span>
            <span>·</span>
            <span className="text-zinc-200">{lang === 'am' ? 'ሲቢኢ ብር' : 'CBE Birr'}</span>
            <span>·</span>
            <span className="text-zinc-500">{lang === 'am' ? 'ቻፓ ዋስትና' : 'Chapa Escrow Engine'}</span>
          </div>

          {/* Action Buttons */}
          <CampaignCheckoutActions
            depositData={createdData}
            mockLabel={
              lang === 'am'
                ? `${formatETB(parsedBudget)} ከፍለህ ማስታወቂያውን አንቃ`
                : `Fund ${formatETB(parsedBudget)} & Activate Campaign`
            }
            onActivated={handleCampaignActivated}
            secondaryButton={
              createdData?.requires_manual_approval ? (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleClose}
                  className="w-full font-bold text-xs"
                >
                  {t('common.done')}
                </Button>
              ) : null
            }
          />
        </div>
      )}

      {/* ========================================================
          PHASE 3: CELEBRATION / CAMPAIGN LIVE OR PENDING REVIEW
          ======================================================== */}
      {modalPhase === 'live' && (
        <div className="space-y-5 animate-fade-in py-3 text-center">
          <div
            className={`w-14 h-14 rounded-xl flex items-center justify-center mx-auto ${
              activatedOutcome === 'pending_review'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500 text-slate-950'
            }`}
          >
            {activatedOutcome === 'pending_review' ? (
              <IconShieldCheck className="w-7 h-7" />
            ) : (
              <IconCheck className="w-7 h-7 stroke-[3]" />
            )}
          </div>

          <div className="space-y-1">
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] mb-1 ${
                activatedOutcome === 'pending_review' ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              <IconSparkles
                className={`w-3.5 h-3.5 ${
                  activatedOutcome === 'pending_review' ? 'text-amber-300' : 'text-emerald-400'
                }`}
              />{' '}
              {activatedOutcome === 'pending_review'
                ? t('advertiser.pendingReviewBadge')
                : lang === 'am'
                ? 'በቀጥታ እየታየ ነው'
                : 'Live in Feed'}
            </div>
            <h3 className="text-xl font-black text-white tracking-tight">
              {activatedOutcome === 'pending_review'
                ? t('advertiser.pendingReviewHeading')
                : lang === 'am'
                ? 'ማስታወቂያው በተሳካ ሁኔታ ነቅቷል!'
                : 'Campaign Successfully Activated!'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {activatedOutcome === 'pending_review'
                ? t('advertiser.pendingReviewBody', { amount: formatETB(parsedBudget) })
                : lang === 'am'
                ? `ማስታወቂያዎ በ ${formatETB(parsedBudget)} በጀት አሁን ለኢትዮጵያውያን ተመልካቾች ክፍት ነው።`
                : `Your promotion is now active with an escrow pool of ${formatETB(parsedBudget)}. Ethiopian viewers can now watch and earn rewards.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-3">
            {activatedOutcome === 'pending_review' ? (
              !advertiserVerified ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    handleClose();
                    navigate('/settings?tab=security#kyb');
                  }}
                  className="flex-1 font-semibold text-xs"
                >
                  {t('advertiser.kybOpenSettingsBtn')}
                </Button>
              ) : null
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  handleClose();
                  navigate('/feed');
                }}
                className="flex-1 font-semibold text-xs"
              >
                {lang === 'am' ? 'በተልዕኮ ገጹ ይመልከቱ →' : 'Watch in Ad Feed →'}
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleClose}
              className="flex-1 font-bold text-xs shadow-xs"
            >
              {lang === 'am' ? 'ተጠናቅቋል · ትንታኔ ይመልከቱ' : 'Done & View Analytics'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
