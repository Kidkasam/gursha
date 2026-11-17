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
import { createCampaignApi, confirmCampaignDepositApi } from '../api/campaignApi';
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

  // Wizard Phase: 'form' | 'funding' | 'live'
  const [modalPhase, setModalPhase] = useState('form');

  // Form Tabs: 'general' | 'targeting' | 'quiz'
  const [activeTab, setActiveTab] = useState('general');

  // Form fields
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(30);
  const [budget, setBudget] = useState('500');
  const [rewardPerView, setRewardPerView] = useState('2.50');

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
  const [activating, setActivating] = useState(false);
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setModalPhase('form');
    setActiveTab('general');
    setTitle('');
    setVideoUrl('');
    setDurationSeconds(30);
    setBudget('500');
    setRewardPerView('2.50');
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

  // Submit initial campaign draft
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !videoUrl.trim() || !budget || !rewardPerView) {
      setActiveTab('general');
      setFormError('Please fill in all required campaign fields.');
      return;
    }

    const parsedBudget = parseFloat(budget);
    const parsedReward = parseFloat(rewardPerView);

    if (isNaN(parsedBudget) || parsedBudget < 1) {
      setActiveTab('general');
      setFormError('Total budget must be at least 1 ETB.');
      return;
    }

    if (isNaN(parsedReward) || parsedReward < 0.1) {
      setActiveTab('general');
      setFormError('Reward per view must be at least 0.10 ETB.');
      return;
    }

    if (parsedReward > parsedBudget) {
      setActiveTab('general');
      setFormError('Reward per view cannot exceed total budget.');
      return;
    }

    const parsedMinAge = parseInt(minAge, 10);
    const parsedMaxAge = parseInt(maxAge, 10);

    if (parsedMinAge < 18 || parsedMaxAge > 100 || parsedMinAge > parsedMaxAge) {
      setActiveTab('targeting');
      setFormError('Invalid age range: Min age must be at least 18 and cannot exceed Max age.');
      return;
    }

    let payload = {
      title: title.trim(),
      video_url: videoUrl.trim(),
      duration_seconds: Number(durationSeconds),
      budget: parsedBudget,
      reward_per_view: parsedReward,
      target_cities: targetCities.length > 0 ? targetCities : null,
      target_genders: targetGender === 'all' ? null : [targetGender],
      min_age: parsedMinAge,
      max_age: parsedMaxAge,
    };

    if (enableCustomQuiz) {
      if (!quizQuestion.trim() || !quizOptionA.trim() || !quizOptionB.trim()) {
        setActiveTab('quiz');
        setFormError('Please enter at least the question and Options A & B.');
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
        setFormError('Please select a valid option that has text for the correct answer.');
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
      setModalPhase('funding');
      showToast('Campaign drafted! Fund the escrow pool to activate.', 'info');
    } catch (err) {
      console.error('Failed to create campaign:', err);
      setFormError(err?.response?.data?.message || 'Failed to create campaign.');
    } finally {
      setCreating(false);
    }
  };

  // Fund Escrow & Activate Campaign
  const handleFundAndActivate = async () => {
    if (!createdData) return;

    // Extract reference from deposit_reference or checkout_url query string
    let ref = createdData.deposit_reference;
    if (!ref && createdData.checkout_url) {
      try {
        const urlObj = new URL(createdData.checkout_url);
        ref = urlObj.searchParams.get('reference');
      } catch {
        const match = createdData.checkout_url.match(/reference=([^&]+)/);
        if (match) ref = match[1];
      }
    }

    setActivating(true);
    try {
      await confirmCampaignDepositApi({ tx_ref: ref });
      setModalPhase('live');
      showToast('🎉 Escrow funded & campaign activated! Now live in feed.', 'success');
      onSuccess?.(createdData?.data);
    } catch (err) {
      console.error('Failed to activate campaign deposit:', err);
      showToast(err?.response?.data?.message || 'Payment simulation failed.', 'error');
    } finally {
      setActivating(false);
    }
  };

  const handleOpenGatewayCheckout = () => {
    if (createdData?.checkout_url) {
      window.open(createdData.checkout_url, '_blank', 'noopener,noreferrer');
    }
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
          ? 'Create New Ad Campaign'
          : modalPhase === 'funding'
          ? 'Fund Campaign Escrow Pool'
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
              <span>1. Video & Budget</span>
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
              <span>2. Targeting</span>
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
              <span>3. Anti-Cheat Quiz</span>
            </button>
          </div>

          {/* TAB 1: GENERAL VIDEO & BUDGET */}
          {activeTab === 'general' && (
            <div className="space-y-4 animate-fade-in">
              <TextInput
                label="Campaign Title"
                placeholder="e.g. Ethiopian Airlines Holiday Promo"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div>
                <TextInput
                  label="Video Stream URL (HLS / Cloudflare Stream / MP4)"
                  placeholder="https://commondatastorage.googleapis.com/.../sample.mp4"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  type="url"
                  required
                />
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-400 font-medium">Quick Sample Videos:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setVideoUrl(
                        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
                      )
                    }
                    className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                  >
                    Telebirr Ad (30s)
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
                    Airlines Ad (60s)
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
                    Ride Hailing (30s)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Target Video Duration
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
                      {dur} Seconds
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  label="Total Budget (ETB)"
                  placeholder="500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  type="number"
                  min="1"
                  step="1"
                  required
                />
                <TextInput
                  label="Reward Per View (ETB)"
                  placeholder="2.50"
                  value={rewardPerView}
                  onChange={(e) => setRewardPerView(e.target.value)}
                  type="number"
                  min="0.10"
                  step="0.05"
                  required
                />
              </div>

              {/* Estimated Reach Micro-Card */}
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">Estimated Reach:</span>
                <span className="font-mono font-black text-emerald-400">
                  ~{estimatedViews} verified views
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: TARGETING */}
          {activeTab === 'targeting' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Target Ethiopian Cities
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
                        {city}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Leave all unselected to target all nationwide viewers.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Target Gender
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'all', label: 'All Genders' },
                    { id: 'male', label: 'Male Only' },
                    { id: 'female', label: 'Female Only' },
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
                  label="Min Age (≥ 18)"
                  value={minAge}
                  onChange={(e) => setMinAge(e.target.value)}
                  type="number"
                  min="18"
                  max="100"
                />
                <TextInput
                  label="Max Age"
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
                  <strong className="text-emerald-300">Proof of Attention:</strong> Viewers must answer this question within 15 seconds of video completion to earn their ETB reward.
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-300">
                <input
                  type="checkbox"
                  checked={enableCustomQuiz}
                  onChange={(e) => setEnableCustomQuiz(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Add custom brand recall question</span>
              </label>

              {enableCustomQuiz && (
                <div className="space-y-3 pt-1">
                  <TextInput
                    label="Recall Question"
                    placeholder="e.g. What discount code was displayed at the end?"
                    value={quizQuestion}
                    onChange={(e) => setQuizQuestion(e.target.value)}
                    required={enableCustomQuiz}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextInput
                      label="Option A"
                      placeholder="e.g. GURSHA2026"
                      value={quizOptionA}
                      onChange={(e) => setQuizOptionA(e.target.value)}
                      required={enableCustomQuiz}
                    />
                    <TextInput
                      label="Option B"
                      placeholder="e.g. FREEBIRR"
                      value={quizOptionB}
                      onChange={(e) => setQuizOptionB(e.target.value)}
                      required={enableCustomQuiz}
                    />
                    <TextInput
                      label="Option C (Optional)"
                      placeholder="e.g. TELEBIRR50"
                      value={quizOptionC}
                      onChange={(e) => setQuizOptionC(e.target.value)}
                    />
                    <TextInput
                      label="Option D (Optional)"
                      placeholder="e.g. ETHIOPIAN10"
                      value={quizOptionD}
                      onChange={(e) => setQuizOptionD(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Correct Answer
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
                          Option {letter}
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
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={creating || loading}
              disabled={creating || loading}
              className="font-bold shadow-xs"
            >
              {creating ? 'Drafting Campaign...' : 'Continue to Escrow Funding →'}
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
            <div className="w-12 h-12 rounded-2xl bg-amber-950/80 text-amber-400 flex items-center justify-center text-xl mx-auto border border-amber-800 shadow-xs">
              <IconWallet className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-lg font-black text-white tracking-tight">
              Deposit Campaign Escrow Pool
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Campaign #{createdData?.data?.id || ''} has been created in Draft status. Complete escrow funding to activate viewer distribution.
            </p>
          </div>

          {/* Escrow Summary Box */}
          <div className="bg-slate-950/80 rounded-2xl border border-slate-800 p-4 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">Campaign:</span>
              <span className="font-bold text-white truncate max-w-[200px]">
                {createdData?.data?.title || title}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">Escrow Deposit:</span>
              <span className="font-black text-emerald-400 text-sm font-mono">
                {formatETB(parsedBudget)}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">Reward / Verified View:</span>
              <span className="font-bold text-slate-200">
                {formatETB(parsedReward)}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-t border-slate-800 pt-2">
              <span className="text-slate-400 font-medium">Estimated Reach:</span>
              <span className="font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded text-[11px]">
                ~{estimatedViews} verified views
              </span>
            </div>
          </div>

          {/* Gateway Badges */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <span className="font-semibold text-amber-400">Telebirr</span>
            <span>&bull;</span>
            <span className="font-semibold text-purple-400">CBE Birr</span>
            <span>&bull;</span>
            <span className="text-slate-500">Chapa Escrow Engine</span>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleFundAndActivate}
              loading={activating}
              disabled={activating}
              className="w-full font-bold shadow-sm shadow-emerald-600/20 text-sm py-3"
            >
              {activating
                ? 'Depositing Escrow & Activating...'
                : `⚡ Fund ${formatETB(parsedBudget)} & Activate Campaign`}
            </Button>

            {createdData?.checkout_url && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleOpenGatewayCheckout}
                className="w-full text-xs text-slate-400 hover:text-white"
              >
                Open External Gateway Checkout ↗
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          PHASE 3: CELEBRATION / CAMPAIGN LIVE
          ======================================================== */}
      {modalPhase === 'live' && (
        <div className="space-y-5 animate-fade-in py-3 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
            <IconCheck className="w-8 h-8 text-white stroke-[3]" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950/80 text-emerald-400 border border-emerald-800 mb-1">
              <IconSparkles className="w-3.5 h-3.5 text-emerald-400" /> Live in Feed
            </div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Campaign Successfully Activated!
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Your promotion is now active with an escrow pool of{' '}
              <strong className="text-white">{formatETB(parsedBudget)}</strong>. Ethiopian viewers can now watch and earn rewards.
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
              Watch in Ad Feed →
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleClose}
              className="flex-1 font-bold text-xs shadow-xs"
            >
              Done & View Analytics
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
