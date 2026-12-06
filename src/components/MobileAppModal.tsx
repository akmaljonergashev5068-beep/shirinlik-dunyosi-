import React from 'react';
import { X, Smartphone, Download, CheckCircle2, Globe } from 'lucide-react';

interface MobileAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export const MobileAppModal: React.FC<MobileAppModalProps> = ({
  isOpen,
  onClose,
  canInstallPwa,
  onInstallPwa,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#221712]/60 backdrop-blur-xs p-4">
      <div className="bg-[#FAF6F0] w-full max-w-md rounded-3xl p-6 shadow-2xl border border-[#E5D7C6] animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#221712] text-[#E6B88A] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-[#221712]">
                Web va Mobil Ilova
              </h3>
              <p className="text-xs text-[#786151]">Android, iOS va Desktop uchun</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#221712] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-[#5C4638]">
          <p>
            <strong>Shirinlik Dunyosi</strong> ham zamonaviy Web sayt, ham to‘liq mobil ilova
            (PWA + Capacitor Android/iOS tayyor) sifatida ishlaydi:
          </p>
          <ul className="space-y-2 text-xs bg-white p-4 rounded-2xl border border-[#EADFD2]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#526E48] shrink-0" />
              <span>Telefoningizda pastki ilova menyusi bilan qulay boshqaruv</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#526E48] shrink-0" />
              <span>Android Chrome &amp; iOS Safari orqali bosh ekranga 1 bosishda o‘rnatish</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#526E48] shrink-0" />
              <span>
                Capacitor konfiguratsiyasi (<code>capacitor.config.json</code>) Android/iOS ilova
                yig‘ish uchun tayyor
              </span>
            </li>
          </ul>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {canInstallPwa ? (
            <button
              onClick={() => {
                onInstallPwa();
                onClose();
              }}
              className="w-full py-3 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Ilovani qurilmaga o‘rnatish
            </button>
          ) : (
            <div className="text-center text-xs text-[#786151] bg-white p-3 rounded-2xl border border-[#EADFD2] flex items-center justify-center gap-2">
              <Globe className="w-4 h-4 text-[#B46A41]" />
              <span>Brauzer menyusidan “Bosh ekranga qo‘shish” tugmasini bosing</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
