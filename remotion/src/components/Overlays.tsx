import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { OverlaySpec } from '../types';

const FONT_STACK = "'Be Vietnam Pro', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const INK = '#3E2E23';
const INK_MUTED = '#6E5844';
const GOLD = '#B8842E';
const VERMILION = '#B84434';

/**
 * Dedicated full-screen storybook parchment backdrop for text-only explainer scenes.
 * Harmonizes 100% with the hand-illustrated watercolor backgrounds & sepia-ink chibi cast.
 */
const StorybookParchmentScene: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 50% 42%, #FAF4E6 0%, #F1E5CE 62%, #E3D2B2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT_STACK,
        color: INK,
        overflow: 'hidden',
      }}
    >
      {/* Subtle decorative outer & inner storybook ink frame */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <rect
          x="48"
          y="42"
          width="1824"
          height="996"
          rx="18"
          fill="none"
          stroke="#4D3B2E"
          strokeWidth="2.5"
          opacity="0.34"
        />
        <rect
          x="62"
          y="56"
          width="1796"
          height="968"
          rx="12"
          fill="none"
          stroke="#B8842E"
          strokeWidth="1.8"
          opacity="0.45"
        />
        {/* Delicate traditional cloud-corner accents */}
        {[
          [82, 76, 1, 1],
          [1838, 76, -1, 1],
          [82, 1004, 1, -1],
          [1838, 1004, -1, -1],
        ].map(([cx, cy, sx, sy], idx) => (
          <g key={idx} transform={`translate(${cx}, ${cy}) scale(${sx}, ${sy})`} opacity="0.48">
            <path
              d="M0,36 L0,0 L36,0 M12,24 L12,12 L24,12"
              fill="none"
              stroke="#4D3B2E"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </svg>

      {/* Centered content container */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: 1560,
          padding: '0 80px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const SceneOverlay: React.FC<{
  overlay: OverlaySpec;
  beatFrame?: number;
}> = ({ overlay, beatFrame }) => {
  const globalFrame = useCurrentFrame();
  const frame = beatFrame ?? globalFrame;
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  // 1. DEDICATED TITLE CARD SCENE
  if (overlay.type === 'title-card') {
    const y = interpolate(enter, [0, 1], [28, 0]);
    return (
      <StorybookParchmentScene>
        <div
          style={{
            textAlign: 'center',
            opacity: enter,
            transform: `translateY(${y}px) scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 26px',
              borderRadius: 999,
              border: `2px solid ${GOLD}`,
              background: 'rgba(184, 132, 46, 0.10)',
              fontSize: 22,
              letterSpacing: 4,
              textTransform: 'uppercase',
              color: VERMILION,
              fontWeight: 800,
              marginBottom: 34,
            }}
          >
            NGUYÊN TÁC TÂY DU KÝ 100 HỒI
          </div>
          <div
            style={{
              fontSize: 78,
              lineHeight: 1.2,
              fontWeight: 900,
              color: INK,
            }}
          >
            Tôn Ngộ Không yếu đi thật,
            <br />
            <span style={{ color: VERMILION }}>hay có lý do khác?</span>
          </div>
          {overlay.subtitle && (
            <div
              style={{
                marginTop: 28,
                fontSize: 30,
                color: INK_MUTED,
                fontWeight: 600,
              }}
            >
              {overlay.subtitle}
            </div>
          )}
        </div>
      </StorybookParchmentScene>
    );
  }

  // 2. DEDICATED QUOTE / CALLOUT SCENE (if ever used as standalone scene)
  if (overlay.type === 'quote-banner') {
    const accentColor = overlay.accent === 'red' ? VERMILION : GOLD;
    return (
      <StorybookParchmentScene>
        <div
          style={{
            textAlign: 'center',
            maxWidth: 1280,
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [20, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 96,
              height: 5,
              borderRadius: 999,
              background: accentColor,
              margin: '0 auto 28px',
            }}
          />
          <div
            style={{
              fontSize: 58,
              fontWeight: 900,
              color: INK,
              lineHeight: 1.28,
            }}
          >
            {overlay.text}
          </div>
          {overlay.subtext && (
            <div style={{ marginTop: 22, fontSize: 30, color: INK_MUTED, fontWeight: 600 }}>
              {overlay.subtext}
            </div>
          )}
        </div>
      </StorybookParchmentScene>
    );
  }

  // 3. DEDICATED THREE-LOSSES BREAKDOWN SCENE
  if (overlay.type === 'three-losses') {
    const cards = [
      {
        num: 'LẦN 1',
        title: 'Nhị Lang Thần + Lão Quân',
        desc: '300 hiệp bất phân, dính vòng Kim Cương Trác (Hồi 6)',
      },
      {
        num: 'LẦN 2',
        title: 'Vương Linh Quan + 36 Lôi Tướng',
        desc: 'Bị chặn đứng ngoài điện Linh Tiêu (Hồi 7)',
      },
      {
        num: 'LẦN 3',
        title: 'Phật Tổ Như Lai',
        desc: 'Thua cược bàn tay Phật, bị đè 500 năm (Hồi 7)',
      },
    ];
    const activeCount = overlay.highlightCount ?? 3;
    return (
      <StorybookParchmentScene>
        <div style={{ width: '100%', opacity: enter }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 3,
              color: VERMILION,
              textAlign: 'center',
              marginBottom: 12,
            }}
          >
            ĐẠI NÁO THIÊN CUNG
          </div>
          <div
            style={{
              fontSize: 52,
              fontWeight: 900,
              color: INK,
              textAlign: 'center',
              marginBottom: 48,
            }}
          >
            Ngộ Không đã thua mấy lần?
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            {cards.map((c, idx) => {
              const cardEnter = spring({
                frame: Math.max(0, frame - idx * 8),
                fps,
                config: { damping: 15, stiffness: 125 },
              });
              const active = idx < activeCount;
              return (
                <div
                  key={c.num}
                  style={{
                    flex: 1,
                    background: active ? 'rgba(255, 251, 242, 0.92)' : 'rgba(244, 234, 214, 0.45)',
                    border: `2.5px solid ${active ? VERMILION : 'rgba(77, 59, 46, 0.22)'}`,
                    borderRadius: 20,
                    padding: '32px 28px',
                    opacity: active ? cardEnter : 0.34,
                    transform: `translateY(${interpolate(cardEnter, [0, 1], [22, 0])}px)`,
                    boxShadow: active ? '0 14px 36px rgba(77, 59, 46, 0.12)' : 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: active ? VERMILION : 'rgba(77, 59, 46, 0.2)',
                      color: '#FFF9EE',
                      fontSize: 19,
                      fontWeight: 800,
                      marginBottom: 18,
                    }}
                  >
                    ✕ {c.num}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: INK, marginBottom: 14, lineHeight: 1.25 }}>
                    {c.title}
                  </div>
                  <div style={{ fontSize: 23, lineHeight: 1.48, color: INK_MUTED, fontWeight: 500 }}>
                    {c.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  // 4. DEDICATED KIM CƯƠNG TRÁC CALLBACK SCENE
  if (overlay.type === 'kim-cuong-trac-callback') {
    return (
      <StorybookParchmentScene>
        <div style={{ width: '100%', opacity: enter }}>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: INK,
              textAlign: 'center',
              marginBottom: 38,
            }}
          >
            Cùng một món đồ — <span style={{ color: VERMILION }}>Kim Cương Trác</span>
          </div>
          <div style={{ display: 'flex', gap: 36, alignItems: 'stretch' }}>
            {[
              {
                badge: 'HỒI 6 · 500 NĂM TRƯỚC',
                bg: 'boi-canh/nui-hoa-qua.png',
                caption: 'Lão Quân ném vòng trúng đầu Ngộ Không → bị bắt.',
              },
              {
                badge: 'HỒI 50–52 · ĐỘNG KIM ĐÂU',
                bg: 'boi-canh/dong-kim-dau.png',
                caption: 'Trâu xanh dùng chính chiếc vòng đó hút sạch Kim Cô Bổng.',
              },
            ].map((item, idx) => (
              <div
                key={item.badge}
                style={{
                  flex: 1,
                  borderRadius: 20,
                  overflow: 'hidden',
                  border: '2.5px solid #4D3B2E',
                  background: '#FFFBF2',
                  boxShadow: '0 16px 38px rgba(77, 59, 46, 0.14)',
                  transform: `translateX(${interpolate(enter, [0, 1], [idx === 0 ? -36 : 36, 0])}px)`,
                }}
              >
                <div style={{ position: 'relative', height: 340, overflow: 'hidden' }}>
                  <Img
                    src={staticFile(item.bg)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 16,
                      left: 16,
                      background: 'rgba(62, 46, 35, 0.90)',
                      color: '#F7DF9D',
                      padding: '8px 16px',
                      borderRadius: 10,
                      fontWeight: 800,
                      fontSize: 18,
                    }}
                  >
                    {item.badge}
                  </div>
                </div>
                <div style={{ padding: '24px 28px', fontSize: 27, lineHeight: 1.4, color: INK, fontWeight: 700 }}>
                  {item.caption}
                </div>
              </div>
            ))}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  // 5. DEDICATED BACKING TABLE EXPLAINER SCENE
  if (overlay.type === 'backing-table') {
    const rows = [
      ['Hoàng Mi Đại Vương', 'Phật Di Lặc', 'Túi Nhân Chủng & Chũm chọe'],
      ['Kim Mao Hống', 'Quan Âm Bồ Tát', 'Lục lạc Tử Kim'],
      ['Sư tử chín đầu', 'Thái Ất Cứu Khổ Thiên Tôn', 'Thú cưỡi'],
      ['Thỏ Ngọc (Thiên Trúc)', 'Hằng Nga', 'Thỏ ngọc cung Trăng'],
      ['Chuột Địa Dũng phu nhân', 'Lý Thiên Vương', 'Con gái nuôi'],
    ];
    return (
      <StorybookParchmentScene>
        <div style={{ width: '100%', opacity: enter }}>
          <div
            style={{
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: 3,
              color: VERMILION,
              textAlign: 'center',
              marginBottom: 10,
            }}
          >
            TỔNG HỢP NGUYÊN TÁC
          </div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              color: INK,
              textAlign: 'center',
              marginBottom: 36,
            }}
          >
            Hồ sơ yêu quái “có chống lưng”
          </div>
          <div
            style={{
              background: 'rgba(255, 251, 242, 0.88)',
              border: '2.5px solid rgba(77, 59, 46, 0.38)',
              borderRadius: 22,
              padding: '28px 36px',
              boxShadow: '0 16px 40px rgba(77, 59, 46, 0.12)',
              display: 'grid',
              gridTemplateColumns: '1.15fr 1.15fr 1.1fr',
              gap: '10px 24px',
              fontSize: 26,
            }}
          >
            <div style={{ fontWeight: 900, color: VERMILION, borderBottom: '2.5px solid rgba(77, 59, 46, 0.35)', paddingBottom: 12 }}>
              Yêu quái
            </div>
            <div style={{ fontWeight: 900, color: VERMILION, borderBottom: '2.5px solid rgba(77, 59, 46, 0.35)', paddingBottom: 12 }}>
              Chủ nhân / Chống lưng
            </div>
            <div style={{ fontWeight: 900, color: VERMILION, borderBottom: '2.5px solid rgba(77, 59, 46, 0.35)', paddingBottom: 12 }}>
              Bảo bối / Quan hệ
            </div>
            {rows.map((r, i) => {
              const isHighlighted = overlay.activeRow !== undefined && overlay.activeRow === i + 1;
              const isPast = overlay.activeRow === undefined || i + 1 <= overlay.activeRow;
              const rowAlpha = isPast
                ? interpolate(frame, [i * 3, i * 3 + 9], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 0.28;
              const rowBg = isHighlighted ? 'rgba(184, 132, 46, 0.16)' : 'transparent';
              return (
                <React.Fragment key={r[0]}>
                  <div style={{ opacity: rowAlpha, background: rowBg, padding: '12px 10px', borderRadius: 8, fontWeight: 800, color: INK, borderBottom: '1px solid rgba(77,59,46,0.14)' }}>
                    {r[0]}
                  </div>
                  <div style={{ opacity: rowAlpha, background: rowBg, padding: '12px 10px', borderRadius: 8, fontWeight: 700, color: '#8F5A18', borderBottom: '1px solid rgba(77,59,46,0.14)' }}>
                    {r[1]}
                  </div>
                  <div style={{ opacity: rowAlpha, background: rowBg, padding: '12px 10px', borderRadius: 8, fontWeight: 500, color: INK_MUTED, borderBottom: '1px solid rgba(77,59,46,0.14)' }}>
                    {r[2]}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  // 6. DEDICATED THREE-REASONS EXPLAINER SCENE
  if (overlay.type === 'three-reasons') {
    const items = [
      {
        n: '01',
        title: 'Huyền thoại bị thổi phồng',
        desc: 'Lúc đại náo thiên cung, Ngộ Không cũng đã thua 3 lần trước các cao thủ thật.',
      },
      {
        n: '02',
        title: 'Đối thủ đã khác',
        desc: 'Đều là người nhà thần tiên, mang theo bảo bối hạng nặng từ thiên đình & Phật môn.',
      },
      {
        n: '03',
        title: 'Công việc đã khác',
        desc: 'Từ đánh nhau tự do → làm vệ sĩ giữ Đường Tăng và bị trói bởi vòng Kim Cô.',
      },
    ];
    return (
      <StorybookParchmentScene>
        <div style={{ width: '100%', opacity: enter }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 3,
              color: VERMILION,
              textAlign: 'center',
              marginBottom: 12,
            }}
          >
            GIẢI ĐÁP CÂU HỎI
          </div>
          <div
            style={{
              fontSize: 50,
              fontWeight: 900,
              color: INK,
              textAlign: 'center',
              marginBottom: 48,
            }}
          >
            Ngộ Không không yếu đi — <span style={{ color: VERMILION }}>3 thứ đã thay đổi</span>
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            {items.map((it, idx) => {
              const isActive = overlay.activeIndex ? overlay.activeIndex === idx + 1 : true;
              return (
                <div
                  key={it.n}
                  style={{
                    flex: 1,
                    padding: '34px 30px',
                    borderRadius: 20,
                    background: isActive ? 'rgba(255, 251, 242, 0.94)' : 'rgba(244, 234, 214, 0.45)',
                    border: `2.5px solid ${isActive ? GOLD : 'rgba(77, 59, 46, 0.2)'}`,
                    opacity: isActive ? 1 : 0.34,
                    transform: isActive && overlay.activeIndex ? 'scale(1.03)' : 'scale(1)',
                    boxShadow: isActive ? '0 14px 36px rgba(77, 59, 46, 0.12)' : 'none',
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 900, color: VERMILION, marginBottom: 10 }}>
                    {it.n}
                  </div>
                  <div style={{ fontSize: 31, fontWeight: 900, color: INK, marginBottom: 14, lineHeight: 1.25 }}>
                    {it.title}
                  </div>
                  <div style={{ fontSize: 23, lineHeight: 1.48, color: INK_MUTED, fontWeight: 500 }}>
                    {it.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  // 7. DEDICATED NOVEL-VS-FILM EXPLAINER SCENE
  if (overlay.type === 'novel-vs-film') {
    const items = [
      {
        n: 'ĐIỂM 1',
        title: 'Ngọc Hoàng chui gầm bàn?',
        desc: 'Chỉ có trên phim 1986. Trong nguyên tác, Ngọc Hoàng bình tĩnh sai người sang mời Phật.',
      },
      {
        n: 'ĐIỂM 2',
        title: 'Độ “dữ” của Ngộ Không',
        desc: 'Nguyên tác đánh chết sáu tên cướp & cả toán cướp (Hồi 14, 56), phim đã lược bớt.',
      },
      {
        n: 'ĐIỂM 3',
        title: '25 tập vs 100 hồi',
        desc: 'Phim cắt bớt nhiều trận cầu cứu nên khán giả dễ nhớ đoạn oai hùng hơn.',
      },
    ];
    return (
      <StorybookParchmentScene>
        <div style={{ width: '100%', opacity: enter }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 3,
              color: VERMILION,
              textAlign: 'center',
              marginBottom: 12,
            }}
          >
            SO SÁNH
          </div>
          <div
            style={{
              fontSize: 50,
              fontWeight: 900,
              color: INK,
              textAlign: 'center',
              marginBottom: 48,
            }}
          >
            Nguyên tác 100 hồi <span style={{ color: GOLD }}>vs</span> Phim 1986
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            {items.map((it, idx) => {
              const isActive = overlay.activeIndex ? overlay.activeIndex === idx + 1 : true;
              return (
                <div
                  key={it.n}
                  style={{
                    flex: 1,
                    padding: '34px 30px',
                    borderRadius: 20,
                    background: isActive ? 'rgba(255, 251, 242, 0.94)' : 'rgba(244, 234, 214, 0.45)',
                    border: `2.5px solid ${isActive ? GOLD : 'rgba(77, 59, 46, 0.2)'}`,
                    opacity: isActive ? 1 : 0.34,
                    transform: isActive && overlay.activeIndex ? 'scale(1.03)' : 'scale(1)',
                    boxShadow: isActive ? '0 14px 36px rgba(77, 59, 46, 0.12)' : 'none',
                  }}
                >
                  <div style={{ fontSize: 21, fontWeight: 900, letterSpacing: 1.5, color: VERMILION, marginBottom: 12 }}>
                    {it.n}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: INK, marginBottom: 14, lineHeight: 1.25 }}>
                    {it.title}
                  </div>
                  <div style={{ fontSize: 23, lineHeight: 1.48, color: INK_MUTED, fontWeight: 500 }}>
                    {it.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  // 8. DEDICATED OUTRO / QUESTION / TEASER SCENE
  if (overlay.type === 'outro-card') {
    const content =
      overlay.mode === 'question'
        ? {
            tag: 'CÂU HỎI BÌNH LUẬN',
            title: 'Nếu Bồ Đề Tổ Sư dạy thêm 100 năm nữa...',
            body: 'Ngộ Không có còn phải đi cầu cứu — hay vấn đề chưa bao giờ nằm ở sức mạnh?',
          }
        : overlay.mode === 'teaser'
        ? {
            tag: 'VIDEO TIẾP THEO',
            title: 'Lục Nhĩ Mi Hầu — Ai thật, ai giả?',
            body: 'Hai con khỉ giống nhau như đúc. Con bị đánh chết hôm ấy thật ra là con nào?',
          }
        : {
            tag: 'CODER KỂ CHUYỆN',
            title: 'Đăng ký kênh & bật chuông thông báo!',
            body: 'Hẹn gặp lại các bác trong số Tây Du Ký tiếp theo.',
          };

    return (
      <StorybookParchmentScene>
        <div
          style={{
            textAlign: 'center',
            maxWidth: 1240,
            opacity: enter,
            transform: `scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 24px',
              borderRadius: 999,
              border: `2px solid ${GOLD}`,
              background: 'rgba(184, 132, 46, 0.10)',
              fontSize: 21,
              letterSpacing: 3.5,
              fontWeight: 800,
              color: VERMILION,
              marginBottom: 28,
            }}
          >
            {content.tag}
          </div>
          <div style={{ fontSize: 64, fontWeight: 900, color: INK, lineHeight: 1.22 }}>
            {content.title}
          </div>
          <div style={{ marginTop: 26, fontSize: 31, color: INK_MUTED, lineHeight: 1.48, fontWeight: 600 }}>
            {content.body}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  return null;
};
