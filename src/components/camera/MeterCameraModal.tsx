'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, RefreshCw, Check, AlertCircle, X, Sparkles, Image as ImageIcon } from 'lucide-react';
import { MeterAnalysisResult } from '@/lib/ai/schemas';

interface MeterCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmReading: (value: number, aiResult: MeterAnalysisResult | null, imageKey: string | null) => void;
  isRtl?: boolean;
}

export function MeterCameraModal({
  isOpen,
  onClose,
  onConfirmReading,
  isRtl = true
}: MeterCameraModalProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<MeterAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [privateImageKey, setPrivateImageKey] = useState<string | null>(null);
  const [confirmedValueInput, setConfirmedValueInput] = useState<string>('');
  const [activeMode, setActiveMode] = useState<'camera' | 'upload'>('camera');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = React.useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [stream]);

  const startCamera = React.useCallback(async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(isRtl ? 'المتصفح لا يدعم الوصول للكاميرا المباشرة.' : 'Browser mediaDevices API not supported.');
      }

      // Try environment (rear) camera first for mobile meter reading
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { exact: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      } catch (e) {
        // Fallback to standard video stream (laptop webcam / default camera)
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      }

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      console.warn('Camera access warning/fallback:', err);
      setCameraError(
        isRtl 
          ? 'تعذر الوصول للكاميرا المباشرة. يمكنك رفع صورة العداد مباشرة من جهازك.' 
          : 'Unable to access live camera stream. You can upload a meter photo directly.'
      );
      setActiveMode('upload');
    }
  }, [isRtl]);

  // Initialize camera stream when modal opens in camera mode
  useEffect(() => {
    if (isOpen && activeMode === 'camera' && !capturedImage) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeMode, capturedImage, startCamera, stopCamera]);

  // Capture frame from active video stream
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    setCapturedImage(dataUrl);
    stopCamera();

    // Automatically trigger vision AI analysis on captured photo
    analyzePhoto(dataUrl);
  };

  // Process file upload from file picker
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Data = event.target?.result as string;
      if (base64Data) {
        setCapturedImage(base64Data);
        analyzePhoto(base64Data);
      }
    };
    reader.readAsDataURL(file);
  };

  // Reset captured image to retake
  const resetCapture = () => {
    setCapturedImage(null);
    setAnalysisResult(null);
    setAnalysisError(null);
    setConfirmedValueInput('');
    if (activeMode === 'camera') {
      startCamera();
    }
  };

  // Send photo base64 payload to Vision AI API
  const analyzePhoto = async (base64Image: string) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setAnalysisError(null);

    // Extract raw base64 content omitting data URL prefix if present
    const cleanBase64 = base64Image.includes(',') 
      ? base64Image.split(',')[1] 
      : base64Image;

    try {
      const res = await fetch('/api/meter/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: cleanBase64,
          householdId: 'household-riyadh-01'
        })
      });

      const data = await res.json();
      if (res.ok && data.success && data.analysis) {
        setAnalysisResult(data.analysis);
        setPrivateImageKey(data.privateImageKey || null);
        setConfirmedValueInput(data.analysis.candidateValue.toString());
      } else {
        const errorMsg = data.error || (isRtl ? 'فشل تحليل الصورة بواسطة Gemini Vision.' : 'Gemini Vision analysis failed.');
        setAnalysisError(errorMsg);
      }
    } catch (err: any) {
      console.error('Meter AI analysis failed:', err);
      setAnalysisError(err?.message || (isRtl ? 'تعذر الاتصال بـ Gemini Vision API.' : 'Failed to connect to Gemini Vision API.'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Confirm reading and pass ground-truth back to parent page
  const handleConfirm = () => {
    const val = parseFloat(confirmedValueInput);
    if (isNaN(val) || val < 0) {
      alert(isRtl ? 'الرجاء إدخال رقم قراءة صحيح' : 'Please enter a valid numeric reading');
      return;
    }
    onConfirmReading(val, analysisResult, privateImageKey);
    stopCamera();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-modal max-w-lg w-full rounded-2xl overflow-hidden shadow-2xl space-y-4 p-5 sm:p-6 border border-slate-700/60 animate-scale-up text-slate-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2 space-x-reverse">
            <Camera className="w-5 h-5 text-sky-400" />
            <h3 className="text-base font-bold text-white">
              {isRtl ? 'ماسح العداد بالذكاء الاصطناعي (Gemini Vision)' : 'Gemini Vision Meter Scanner'}
            </h3>
          </div>

          <button 
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher: Live Camera vs Device File Upload */}
        <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => {
              setActiveMode('camera');
              if (capturedImage) resetCapture();
            }}
            className={`flex-1 py-2 rounded-lg flex items-center justify-center space-x-1.5 space-x-reverse transition ${
              activeMode === 'camera' 
                ? 'bg-sky-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{isRtl ? 'الكاميرا المباشرة' : 'Live Camera'}</span>
          </button>

          <button
            onClick={() => {
              setActiveMode('upload');
              stopCamera();
            }}
            className={`flex-1 py-2 rounded-lg flex items-center justify-center space-x-1.5 space-x-reverse transition ${
              activeMode === 'upload' 
                ? 'bg-sky-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isRtl ? 'رفع صورة من الجهاز' : 'Upload Image'}</span>
          </button>
        </div>

        {/* Viewfinder / Captured Photo Frame */}
        <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center group shadow-inner">
          
          {/* Active Viewfinder Stream */}
          {activeMode === 'camera' && !capturedImage && (
            <>
              <video 
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              
              {/* Meter Alignment Frame Mask */}
              <div className="absolute inset-4 border-2 border-dashed border-sky-400/70 rounded-lg pointer-events-none flex flex-col justify-between p-3">
                <span className="text-[10px] text-sky-300 bg-slate-900/80 px-2 py-0.5 rounded backdrop-blur self-center">
                  {isRtl ? 'ضع أرقام العداد داخل المستطيل' : 'Align meter numbers within rectangle'}
                </span>
                <span className="text-[10px] text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded backdrop-blur self-center font-mono">
                  {isRtl ? 'تأكد من وضوح الإضاءة' : 'Ensure clear lighting'}
                </span>
              </div>
            </>
          )}

          {/* Captured / Uploaded Image Preview */}
          {capturedImage && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img 
              src={capturedImage} 
              alt="Meter Snapshot" 
              className="w-full h-full object-contain bg-slate-950" 
            />
          )}

          {/* File Upload Screen */}
          {activeMode === 'upload' && !capturedImage && (
            <div className="text-center p-6 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-700 mx-auto flex items-center justify-center text-sky-400">
                <ImageIcon className="w-6 h-6" />
              </div>
              <p className="text-xs text-slate-300">
                {isRtl ? 'اختر صورة عداد المياه من جهازك أو مكتبة الصور' : 'Select a water meter image from your device gallery'}
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold shadow transition"
              >
                {isRtl ? 'استعراض الصور' : 'Browse Files'}
              </button>
              <input 
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          )}

          {/* Analyzing Loading Overlay */}
          {isAnalyzing && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center space-y-3 z-20">
              <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
              <span className="text-xs text-sky-300 font-medium">
                {isRtl ? 'جاري تحليل الصورة بواسطة Gemini Vision AI...' : 'Analyzing image with Gemini Vision AI...'}
              </span>
            </div>
          )}

          {/* Camera Error Message */}
          {cameraError && activeMode === 'camera' && !capturedImage && (
            <div className="absolute inset-0 bg-slate-950/95 p-4 flex flex-col items-center justify-center text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-amber-400" />
              <p className="text-xs text-slate-300 max-w-xs">{cameraError}</p>
              <button
                onClick={() => setActiveMode('upload')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded-lg text-xs font-medium border border-slate-700"
              >
                {isRtl ? 'الانتقال لرفع الملفات' : 'Switch to File Upload'}
              </button>
            </div>
          )}
        </div>

        {/* Shutter / Capture Button for Live Camera */}
        {activeMode === 'camera' && !capturedImage && stream && (
          <button
            onClick={capturePhoto}
            className="w-full py-3 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-sky-600/30 flex items-center justify-center space-x-2 space-x-reverse transition"
          >
            <Camera className="w-5 h-5" />
            <span>{isRtl ? 'التقاط صورة العداد الآن' : 'Capture Meter Photo Now'}</span>
          </button>
        )}

        {/* Error Display for Gemini Vision API Failures */}
        {analysisError && (
          <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 space-y-1 text-xs">
            <div className="flex items-center space-x-2 space-x-reverse text-red-400 font-bold">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <span>{isRtl ? 'فشل تحليل الذكاء الاصطناعي (Gemini Vision)' : 'Gemini Vision AI Analysis Failed'}</span>
            </div>
            <p className="text-red-200/90 text-[11px] leading-relaxed">
              {analysisError}
            </p>
            <p className="text-slate-400 text-[10px] pt-1 border-t border-red-900/40 mt-1">
              {isRtl ? 'يمكنك إدخال القراءة الفعلية يدوياً في الحقل أدناه.' : 'You can enter the meter reading manually in the input field below.'}
            </p>
          </div>
        )}

        {/* AI Analysis Results Preview */}
        {analysisResult && (
          <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="badge-ai px-2 py-0.5 rounded-full font-medium text-[11px] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-purple-400" />
                AI_INFERRED (قراءة الذكاء الاصطناعي المقترحة)
              </span>

              <span className="text-purple-300 font-mono text-[11px]">
                {isRtl ? 'نسبة الثقة:' : 'Confidence:'} {Math.round(analysisResult.confidence * 100)}%
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-slate-300">{isRtl ? 'القراءة المستخرجة تلقائياً:' : 'Detected Value:'}</span>
              <span className="text-xl font-extrabold text-purple-300 font-mono">
                {analysisResult.candidateValue} m³
              </span>
            </div>

            <p className="text-[11px] text-purple-200/80 italic border-t border-purple-800/40 pt-1.5 mt-1">
              {analysisResult.meterConditionNotes}
            </p>
          </div>
        )}

        {/* User Confirmation Keypad & Entry (Human in the Loop) */}
        {capturedImage && (
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <label className="block text-slate-200 font-semibold">
                {isRtl ? 'تأكيد أو تعديل القراءة الفعلية (m³):' : 'Confirm or Edit Actual Reading (m³):'}
              </label>

              <button
                onClick={resetCapture}
                className="text-sky-400 hover:underline text-[11px]"
              >
                {isRtl ? 'إعادة التقاط الصورة' : 'Retake Snapshot'}
              </button>
            </div>

            <input 
              type="number"
              step="0.01"
              value={confirmedValueInput}
              onChange={(e) => setConfirmedValueInput(e.target.value)}
              placeholder="e.g. 438.39"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-lg font-mono text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
            />

            <span className="text-[10px] text-slate-400 block">
              {isRtl 
                ? '⚠️ يتطلب النظام تأكيد المستخدم للتحقق البشري قبل تسجيل الاستهلاك المعتمد (MEASURED).' 
                : '⚠️ Ground-truth measured data requires explicit human confirmation.'}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        {capturedImage && (
          <div className="flex gap-3 pt-1">
            <button
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>

            <button
              onClick={handleConfirm}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-emerald-600/25 flex items-center justify-center space-x-1 space-x-reverse transition"
            >
              <Check className="w-4 h-4" />
              <span>{isRtl ? 'تأكيد القراءة وحفظ الاستهلاك' : 'Confirm & Save Reading'}</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
