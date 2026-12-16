import React, { useState } from 'react';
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
import { formatETB } from '@/shared/utils';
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

export default function CampaignCreateModal({
  isOpen,
  onClose,
  onSuccess,
  onCreate, // backward-compatibility
  loading = false,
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
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadedMedia, setUploadedMedia] = useState(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(30);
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
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setModalPhase('form');
    setActiveTab('general');
    setTitle('');
    setVideoSourceMode('url');
    setVideoUrl('');
    setUploadedMedia(null);
    setUploadingMedia(false);
    setUploadProgress(0);
    setDurationSeconds(30);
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

  const handleVideoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingMedia(true);
    setUploadProgress(0);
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
        showToast(t('advertiser.videoUploadSuccess'), 'success');
      }
    } catch (err) {
      setUploadedMedia(null);
      setFormError(err?.response?.data?.message || t('advertiser.videoUploadErr'));
    } finally {
      setUploadingMedia(false);
    }
  };

  // Submit initial campaign draft
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const hasMedia =
      videoSourceMode === 'upload'
        ? Boolean(uploadedMedia?.media_path)
        : Boolean(videoUrl.trim());

    if (!title.trim() || !hasMedia || !budget || !rewardPerView) {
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

    let payload = {
      title: title.trim(),
      ...(videoSourceMode === 'upload'
        ? { media_path: uploadedMedia?.media_path }
        : { video_url: videoUrl.trim() }),
      duration_seconds: Number(durationSeconds),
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
        setModalPhase('live');
        onSuccess?.(res?.data);
        showToast(t('advertiser.bankAutoVerifiedToast'), 'success');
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
      console.error('Failed to create campaign:', err);
      setFormError(
        err?.response?.data?.message ||
          (lang === 'am' ? 'ማስታወቂያ መፍጠር አልተቻለም።' : 'Failed to create campaign.')
      );
    } finally {
      setCreating(false);
    }
  };

  const handleCampaignActivated = () => {
    setModalPhase('live');
    showToast(
      lang === 'am'
        ? 'የዋስትና በጀቱ ተሞልቶ ማስታወቂያው ነቅቷል! አሁን በተልዕኮ ገጹ ይታያል።'
        : 'Escrow funded & campaign activated! Now live in feed.',
      'success'
    );
    onSuccess?.(createdData?.data);
  };

  const parsedBudget = parseFloat(budget) || 0;
  const parsedReward = parseFloat(rewardPerView) || 1;
  const estimatedViews = parsedReward > 0 ? Math.floor(parsedBudget / parsedReward) : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        modalPhase === 'form'
          ? t('advertiser.createCampaignModal')
          : modalPhase === 'funding'
          ? lang === 'am'
            ? 'የማስታወቂያ የዋስትና በጀት ይሙሉ'
            : 'Fund Campaign Escrow Pool'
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
          <div className="flex border-b border-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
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
              className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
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
              className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                activeTab === 'quiz'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <IconShieldCheck className="w-3.5 h-3.5 text-current" />
              <span>{t('advertiser.tabQuiz')}</span>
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
                      onClick={() => setVideoSourceMode('url')}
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
                        onClick={() =>
                          setVideoUrl(
                            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
                          )
                        }
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {lang === 'am' ? 'ቴሌብር (30 ሰ)' : 'Telebirr Ad (30s)'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setVideoUrl(
                            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                          )
                        }
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {lang === 'am' ? 'አየር መንገድ (60 ሰ)' : 'Airlines Ad (60s)'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setVideoUrl(
                            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'
                          )
                        }
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {lang === 'am' ? 'ታክሲ (30 ሰ)' : 'Ride Hailing (30s)'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#09090b] border border-dashed border-white/[0.15] space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-white">{t('advertiser.uploadFilePrompt')}</p>
                        <p className="text-[11px] text-zinc-500">{t('advertiser.uploadFileHint')}</p>
                      </div>
                      <label className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer transition shrink-0">
                        {uploadingMedia ? `${uploadProgress}%` : t('advertiser.chooseVideoBtn')}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,.mp4,.webm"
                          onChange={handleVideoFileChange}
                          disabled={uploadingMedia}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {uploadedMedia?.media_path && (
                      <div className="flex items-center justify-between text-[11px] font-mono bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5 text-emerald-300">
                        <span className="truncate">{uploadedMedia.filename}</span>
                        <span className="shrink-0 ml-2">
                          {Math.max(1, Math.round((uploadedMedia.size_bytes || 0) / 1024))} KB
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  {lang === 'am' ? 'የቪዲዮ ርዝመት' : 'Target Video Duration'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[15, 30, 60].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDurationSeconds(dur)}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition ${
                        durationSeconds === dur
                          ? 'border-emerald-500 bg-emerald-950/80 text-emerald-300 shadow-xs'
                          : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {dur} {lang === 'am' ? 'ሰከንድ' : 'Seconds'}
                    </button>
                  ))}
                </div>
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

              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-300">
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

              {enableCustomQuiz && (
                <div className="space-y-3 pt-1">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextInput
                      label={lang === 'am' ? 'ምርጫ A' : 'Option A'}
                      placeholder="e.g. GURSHA2026"
                      value={quizOptionA}
                      onChange={(e) => setQuizOptionA(e.target.value)}
                      required={enableCustomQuiz}
                    />
                    <TextInput
                      label={lang === 'am' ? 'ምርጫ B' : 'Option B'}
                      placeholder="e.g. FREEBIRR"
                      value={quizOptionB}
                      onChange={(e) => setQuizOptionB(e.target.value)}
                      required={enableCustomQuiz}
                    />
                    <TextInput
                      label={lang === 'am' ? 'ምርጫ C (አማራጭ)' : 'Option C (Optional)'}
                      placeholder="e.g. TELEBIRR50"
                      value={quizOptionC}
                      onChange={(e) => setQuizOptionC(e.target.value)}
                    />
                    <TextInput
                      label={lang === 'am' ? 'ምርጫ D (አማራጭ)' : 'Option D (Optional)'}
                      placeholder="e.g. ETHIOPIAN10"
                      value={quizOptionD}
                      onChange={(e) => setQuizOptionD(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      {lang === 'am' ? 'ትክክለኛ መልስ' : 'Correct Answer'}
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {['A', 'B', 'C', 'D'].map((letter) => (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => setQuizCorrectOption(letter)}
                          className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition ${
                            quizCorrectOption === letter
                              ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
                              : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {lang === 'am' ? `ምርጫ ${letter}` : `Option ${letter}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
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
              disabled={creating || loading}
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
          PHASE 3: CELEBRATION / CAMPAIGN LIVE
          ======================================================== */}
      {modalPhase === 'live' && (
        <div className="space-y-5 animate-fade-in py-3 text-center">
          <div className="w-14 h-14 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center mx-auto">
            <IconCheck className="w-7 h-7 stroke-[3]" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400 mb-1">
              <IconSparkles className="w-3.5 h-3.5 text-emerald-400" />{' '}
              {lang === 'am' ? 'በቀጥታ እየታየ ነው' : 'Live in Feed'}
            </div>
            <h3 className="text-xl font-black text-white tracking-tight">
              {lang === 'am' ? 'ማስታወቂያው በተሳካ ሁኔታ ነቅቷል!' : 'Campaign Successfully Activated!'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {lang === 'am'
                ? `ማስታወቂያዎ በ ${formatETB(parsedBudget)} በጀት አሁን ለኢትዮጵያውያን ተመልካቾች ክፍት ነው።`
                : `Your promotion is now active with an escrow pool of ${formatETB(parsedBudget)}. Ethiopian viewers can now watch and earn rewards.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-3">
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
