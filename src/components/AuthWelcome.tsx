import { BarChart3, Footprints, HeartPulse, Utensils } from 'lucide-react';
import { WELLNESS_IMAGES } from '../types/health';
import { WellnessImage } from './WellnessImage';

interface AuthWelcomeProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

const FEATURES = [
  {
    icon: Footprints,
    title: 'Đếm bước chân mỗi ngày',
    description: 'Theo dõi số bước, quãng đường và lượng nước uống kèm bộ bấm giờ đi bộ trực tiếp.',
  },
  {
    icon: HeartPulse,
    title: 'Ghi chép bài tập nhẹ nhàng',
    description: 'Chọn nhanh Pilates, yoga, chạy bộ hay đi bộ với ước tính calo tiêu thụ tự động.',
  },
  {
    icon: Utensils,
    title: 'Chế độ ăn uống cân bằng',
    description: 'Theo dõi calo, đạm, tinh bột và chất béo theo từng bữa ăn sáng, trưa, tối, phụ.',
  },
  {
    icon: BarChart3,
    title: 'Biểu đồ tiến độ rõ ràng',
    description: 'Xem xu hướng 7, 14 và 30 ngày để giữ nhịp rèn luyện ổn định mỗi tuần.',
  },
];

export function AuthWelcome({ onSignIn, signingIn, authError }: AuthWelcomeProps) {
  return (
    <div className="min-h-screen bg-[#FDF8FA] flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-display text-2xl font-bold tracking-tight text-[#2D1B22] whitespace-nowrap shrink-0">
          Hồng Nhịp
        </span>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-5 py-2.5 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? 'Đang kết nối...' : 'Đăng nhập'}
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 pt-6 pb-16 flex flex-col justify-center gap-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8 pr-0 lg:pr-4">
            <p className="text-sm font-medium text-[#C95B7F] mb-3">
              Sức khoẻ mỗi ngày · Dịu nhẹ &amp; bền vững
            </p>
            <h1
              className="font-display text-4xl sm:text-5xl font-bold text-[#2D1B22] leading-[1.15] tracking-tight mb-5"
              style={{ textWrap: 'balance' }}
            >
              Chăm sóc cơ thể theo nhịp riêng của bạn
            </h1>
            <p className="text-base text-[#6F545F] leading-relaxed max-w-xl mb-8">
              Hồng Nhịp giúp bạn theo dõi bước chân, lưu lại bài tập, cân đối bữa ăn và nhìn thấy
              tiến độ của mình qua những biểu đồ rõ ràng, dễ hiểu. Mọi dữ liệu đều được lưu riêng tư
              theo tài khoản của bạn.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[48px]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.04 3.06v2.54h3.3c1.93-1.78 3.04-4.4 3.04-7.5 0-.72-.06-1.42-.18-2.09z"
                  />
                  <path
                    fill="currentColor"
                    fillOpacity="0.88"
                    d="M12.17 21.5c2.76 0 5.07-.91 6.76-2.47l-3.3-2.54c-.91.61-2.08.97-3.46.97-2.66 0-4.92-1.8-5.73-4.21H3.03v2.62a10.2 10.2 0 0 0 9.14 5.63z"
                  />
                  <path
                    fill="currentColor"
                    fillOpacity="0.72"
                    d="M6.44 13.25a6.12 6.12 0 0 1 0-3.9V6.73H3.03a10.2 10.2 0 0 0 0 9.14l3.41-2.62z"
                  />
                  <path
                    fill="currentColor"
                    fillOpacity="0.8"
                    d="M12.17 5.14c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.24 2.09 14.93 1.1 12.17 1.1a10.2 10.2 0 0 0-9.14 5.63l3.41 2.62c.81-2.41 3.07-4.21 5.73-4.21z"
                  />
                </svg>
                <span>{signingIn ? 'Đang mở đăng nhập...' : 'Bắt đầu với Google'}</span>
              </button>
              <span className="text-xs text-[#6F545F]">
                Riêng tư · Đồng bộ tự động trên mọi thiết bị
              </span>
            </div>

            {authError && (
              <p className="mt-4 text-sm text-[#A9324F] bg-[#FDEEF2] border border-[#F4C7D6] rounded-2xl px-4 py-3">
                {authError}
              </p>
            )}
          </div>

          <div className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-[#EED8E2] min-h-[300px] lg:min-h-[420px]">
            <WellnessImage
              src={WELLNESS_IMAGES.heroMorning}
              alt="Góc tập yoga buổi sáng tông hồng pastel bên ánh nắng dịu"
              fallbackLabel="Góc rèn luyện buổi sáng"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2D1B22]/65 via-[#2D1B22]/25 to-transparent flex items-end p-6">
              <p className="text-sm text-white/95 font-medium">
                Thói quen nhỏ mỗi ngày tạo nên thay đổi dài lâu.
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-[#EED8E2]">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="py-2">
                <div className="w-10 h-10 rounded-2xl bg-[#FAF0F4] text-[#C95B7F] flex items-center justify-center mb-3.5">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-base font-semibold text-[#2D1B22] mb-1.5">{item.title}</h2>
                <p className="text-sm text-[#6F545F] leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="max-w-6xl w-full mx-auto px-6 py-6 border-t border-[#EED8E2] text-xs text-[#6F545F] flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>Hồng Nhịp — Nhật ký sức khoẻ cá nhân</span>
        <span>Dữ liệu được bảo vệ riêng theo từng tài khoản</span>
      </footer>
    </div>
  );
}
