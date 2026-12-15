import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { OverlaySpec } from '../types';

const FONT_STACK = "'Be Vietnam Pro', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const panelStyle: React.CSSProperties = {
  background: 'linear-gradient(145deg, rgba(24, 18, 14, 0.92), rgba(40, 27, 18, 0.90))',
  border: '2px solid rgba(242, 198, 109, 0.65)',
  borderRadius: 24,
  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 240, 200, 0.2)',
  color: '#FDF6E3',
  fontFamily: FONT_STACK,
  backdropFilter: 'blur(8px)',
};

export const SceneOverlay: React.FC<{ overlay: OverlaySpec }> = ({ overlay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const baseWrapper: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: 40,
    paddingBottom: 110,
  };

  if (overlay.type === 'title-card') {
    const y = interpolate(enter, [0, 1], [36, 0]);
    return (
      <div style={{ ...baseWrapper, alignItems: 'flex-start', paddingTop: 115 }}>
        <div
          style={{
            ...panelStyle,
            padding: '40px 58px',
            maxWidth: 1080,
            textAlign: 'center',
            opacity: enter,
            transform: `translateY(${y}px) scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
          }}
        >
          <div
            style={{
              fontSize: 22,
              letterSpacing: 4,
              textTransform: 'uppercase',
              color: '#F2C66D',
              fontWeight: 700,
              marginBottom: 18,
            }}
          >
            KÊNH VĂN VẺ · NGUYÊN TÁC TÂY DU KÝ 100 HỒI
          </div>
          <div
            style={{
              fontSize: 64,
              lineHeight: 1.2,
              fontWeight: 800,
              color: '#FFF9EB',
              textShadow: '0 4px 20px rgba(0,0,0,0.6)',
            }}
          >
            Tôn Ngộ Không yếu đi thật,
            <br />
            <span style={{ color: '#F5B841' }}>hay có lý do khác?</span>
          </div>
          {overlay.subtitle && (
            <div
              style={{
                marginTop: 22,
                fontSize: 28,
                color: '#E6D6B8',
                fontWeight: 500,
              }}
            >
              {overlay.subtitle}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (overlay.type === 'quote-banner') {
    const accentColor = overlay.accent === 'red' ? '#E85D4A' : '#F2C66D';
    return (
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          zIndex: 40,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            ...panelStyle,
            borderColor: accentColor,
            padding: '22px 44px',
            maxWidth: 1160,
            textAlign: 'center',
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [-24, 0])}px)`,
          }}
        >
          <div
            style={{
              fontSize: 38,
              fontWeight: 800,
              color: accentColor,
              lineHeight: 1.3,
            }}
          >
            {overlay.text}
          </div>
          {overlay.subtext && (
            <div style={{ marginTop: 8, fontSize: 24, color: '#EDE0C8' }}>
              {overlay.subtext}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (overlay.type === 'three-losses') {
    const cards = [
      {
        num: 'LẦN 1',
        title: 'Nhị Lang Thần + Lão Quân',
        desc: 'Đánh 300 hiệp bất phân thắng bại, dính Kim Cương Trác vào đầu (Hồi 6)',
      },
      {
        num: 'LẦN 2',
        title: 'Vương Linh Quan + 36 Lôi Tướng',
        desc: 'Bị chặn ngay ngoài điện Linh Tiêu, đánh mãi không phá được vòng vây (Hồi 7)',
      },
      {
        num: 'LẦN 3',
        title: 'Phật Tổ Như Lai',
        desc: 'Không nhảy khỏi bàn tay Phật, bị đè dưới núi Ngũ Hành 500 năm (Hồi 7)',
      },
    ];
    const activeCount = overlay.highlightCount ?? 3;
    return (
      <div style={baseWrapper}>
        <div
          style={{
            ...panelStyle,
            padding: '34px 42px',
            width: 1360,
            opacity: enter,
          }}
        >
          <div
            style={{
              fontSize: 34,
              fontWeight: 800,
              color: '#F2C66D',
              textAlign: 'center',
              marginBottom: 28,
            }}
          >
            ĐẠI NÁO THIÊN CUNG: NGỘ KHÔNG THUA MẤY LẦN?
          </div>
          <div style={{ display: 'flex', gap: 24 }}>
            {cards.map((c, idx) => {
              const cardEnter = spring({
                frame: Math.max(0, frame - idx * 8),
                fps,
                config: { damping: 14, stiffness: 120 },
              });
              const active = idx < activeCount;
              return (
                <div
                  key={c.num}
                  style={{
                    flex: 1,
                    background: active
                      ? 'rgba(232, 93, 74, 0.16)'
                      : 'rgba(255, 255, 255, 0.05)',
                    border: `2px solid ${active ? '#E85D4A' : 'rgba(255,255,255,0.18)'}`,
                    borderRadius: 18,
                    padding: '24px 24px',
                    opacity: cardEnter,
                    transform: `translateY(${interpolate(cardEnter, [0, 1], [24, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '4px 14px',
                      borderRadius: 999,
                      background: '#E85D4A',
                      color: '#FFF',
                      fontSize: 18,
                      fontWeight: 800,
                      marginBottom: 14,
                    }}
                  >
                    ✕ {c.num}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: '#FFF8E7', marginBottom: 10 }}>
                    {c.title}
                  </div>
                  <div style={{ fontSize: 20, lineHeight: 1.45, color: '#E2D4BC' }}>
                    {c.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (overlay.type === 'kim-cuong-trac-callback') {
    return (
      <div style={baseWrapper}>
        <div
          style={{
            ...panelStyle,
            padding: '32px 40px',
            width: 1360,
            opacity: enter,
          }}
        >
          <div
            style={{
              fontSize: 34,
              fontWeight: 800,
              color: '#F2C66D',
              textAlign: 'center',
              marginBottom: 24,
            }}
          >
            CÙNG MỘT MÓN ĐỒ — KIM CƯƠNG TRÁC (THÁI THƯỢNG LÃO QUÂN)
          </div>
          <div style={{ display: 'flex', gap: 28, alignItems: 'stretch' }}>
            {[
              {
                badge: 'HỒI 6 · 500 NĂM TRƯỚC',
                bg: 'boi-canh/nui-hoa-qua.png',
                caption: 'Lão Quân ném vòng trúng đầu Ngộ Không → bị bắt.',
              },
              {
                badge: 'HỒI 50–52 · ĐỘNG KIM ĐÂU',
                bg: 'boi-canh/dong-yeu-quai.png',
                caption: 'Trâu xanh dùng chính cái vòng đó hút sạch Kim Cô Bổng & binh khí thiên đình.',
              },
            ].map((item, idx) => (
              <div
                key={item.badge}
                style={{
                  flex: 1,
                  borderRadius: 18,
                  overflow: 'hidden',
                  border: '2px solid rgba(242,198,109,0.55)',
                  background: 'rgba(15,12,10,0.85)',
                  transform: `translateX(${interpolate(
                    enter,
                    [0, 1],
                    [idx === 0 ? -40 : 40, 0]
                  )}px)`,
                }}
              >
                <div style={{ position: 'relative', height: 270, overflow: 'hidden' }}>
                  <Img
                    src={staticFile(item.bg)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 14,
                      left: 14,
                      background: 'rgba(20, 14, 10, 0.85)',
                      color: '#F2C66D',
                      padding: '6px 14px',
                      borderRadius: 10,
                      fontWeight: 800,
                      fontSize: 18,
                      border: '1px solid rgba(242,198,109,0.5)',
                    }}
                  >
                    {item.badge}
                  </div>
                </div>
                <div style={{ padding: '18px 22px', fontSize: 22, lineHeight: 1.4, color: '#F7ECD8' }}>
                  {item.caption}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (overlay.type === 'backing-table') {
    const rows = [
      ['Trâu xanh (Độc Giác Tỷ)', 'Thái Thượng Lão Quân', 'Kim Cương Trác'],
      ['Sư tử xanh & Voi trắng', 'Văn Thù & Phổ Hiền Bồ Tát', 'Thú cưỡi'],
      ['Kim Sí Đại Bằng', 'Cậu của Phật Tổ Như Lai', 'Họ hàng Tây Thiên'],
      ['Hoàng Mi Đại Vương', 'Phật Di Lặc', 'Túi Nhân Chủng & Chũm chọe'],
      ['Kim Mao Hống', 'Quan Âm Bồ Tát', 'Lục lạc Tử Kim'],
      ['Sư tử chín đầu', 'Thái Ất Cứu Khổ Thiên Tôn', 'Thú cưỡi'],
      ['Thỏ Ngọc / Chuột Địa Dũng', 'Hằng Nga / Lý Thiên Vương', 'Thú cưng / Con gái nuôi'],
    ];
    return (
      <div style={baseWrapper}>
        <div
          style={{
            ...panelStyle,
            padding: '28px 38px',
            width: 1320,
            opacity: enter,
          }}
        >
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: '#F2C66D',
              textAlign: 'center',
              marginBottom: 18,
            }}
          >
            DANH SÁCH YÊU QUÁI "CÓ CHỐNG LƯNG"
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.15fr 1.15fr 1fr',
              gap: '10px 20px',
              fontSize: 21,
            }}
          >
            <div style={{ fontWeight: 800, color: '#F2C66D', borderBottom: '2px solid rgba(242,198,109,0.5)', paddingBottom: 8 }}>
              Yêu quái
            </div>
            <div style={{ fontWeight: 800, color: '#F2C66D', borderBottom: '2px solid rgba(242,198,109,0.5)', paddingBottom: 8 }}>
              Chủ nhân / Chống lưng
            </div>
            <div style={{ fontWeight: 800, color: '#F2C66D', borderBottom: '2px solid rgba(242,198,109,0.5)', paddingBottom: 8 }}>
              Bảo bối / Quan hệ
            </div>
            {rows.map((r, i) => {
              const rowAlpha = interpolate(frame, [i * 5, i * 5 + 10], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <React.Fragment key={r[0]}>
                  <div style={{ opacity: rowAlpha, padding: '6px 0', fontWeight: 700, color: '#FFF7E6', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    {r[0]}
                  </div>
                  <div style={{ opacity: rowAlpha, padding: '6px 0', color: '#F5C97B', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    {r[1]}
                  </div>
                  <div style={{ opacity: rowAlpha, padding: '6px 0', color: '#D9CCB5', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    {r[2]}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (overlay.type === 'three-reasons') {
    const items = [
      {
        n: '01',
        title: 'Huyền thoại bị thổi phồng',
        desc: 'Đại náo thiên cung cũng đã thua 3 lần trước cao thủ & bảo bối.',
      },
      {
        n: '02',
        title: 'Đối thủ đã khác',
        desc: 'Không còn là thiên binh thường mà là người nhà thần tiên cầm bảo bối xịn.',
      },
      {
        n: '03',
        title: 'Công việc đã khác',
        desc: 'Từ đánh tự do thành vệ sĩ bảo vệ Đường Tăng + bị ràng buộc vòng Kim Cô.',
      },
    ];
    return (
      <div style={{ ...baseWrapper, alignItems: 'flex-start', paddingTop: 92 }}>
        <div
          style={{
            ...panelStyle,
            padding: '26px 36px',
            width: 1380,
            opacity: enter,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 800, color: '#F2C66D', textAlign: 'center', marginBottom: 20 }}>
            NGỘ KHÔNG KHÔNG YẾU ĐI — CÓ 3 THỨ ĐÃ THAY ĐỔI
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {items.map((it, idx) => {
              const isActive = overlay.activeIndex ? overlay.activeIndex === idx + 1 : true;
              return (
                <div
                  key={it.n}
                  style={{
                    flex: 1,
                    padding: '18px 20px',
                    borderRadius: 16,
                    background: isActive ? 'rgba(242, 198, 109, 0.16)' : 'rgba(255,255,255,0.04)',
                    border: `2px solid ${isActive ? '#F2C66D' : 'rgba(255,255,255,0.15)'}`,
                    opacity: isActive ? 1 : 0.45,
                  }}
                >
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#F2C66D' }}>{it.n}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, marginBottom: 8 }}>{it.title}</div>
                  <div style={{ fontSize: 19, lineHeight: 1.4, color: '#E3D5BC' }}>{it.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (overlay.type === 'novel-vs-film') {
    const items = [
      {
        n: '1',
        title: 'Ngọc Hoàng chui gầm bàn?',
        desc: 'Chỉ có trên phim 1986. Nguyên tác: Ngọc Hoàng bình tĩnh sai Chân Quân đi mời Phật Tổ.',
      },
      {
        n: '2',
        title: 'Độ "dữ" của Ngộ Không',
        desc: 'Nguyên tác đánh chết sáu tên cướp & cả toán cướp. Phim 1986 giảm nhẹ cho khán giả nhỏ tuổi.',
      },
      {
        n: '3',
        title: 'Số lượng kiếp nạn',
        desc: 'Phim 1986 chỉ có 25 tập, lược bớt nhiều trận Ngộ Không phải đi cầu cứu.',
      },
    ];
    return (
      <div style={{ ...baseWrapper, alignItems: 'flex-start', paddingTop: 92 }}>
        <div style={{ ...panelStyle, padding: '26px 36px', width: 1380, opacity: enter }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#F2C66D', textAlign: 'center', marginBottom: 20 }}>
            NGUYÊN TÁC 100 HỒI vs PHIM 1986
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {items.map((it, idx) => {
              const isActive = overlay.activeIndex ? overlay.activeIndex === idx + 1 : true;
              return (
                <div
                  key={it.n}
                  style={{
                    flex: 1,
                    padding: '18px 20px',
                    borderRadius: 16,
                    background: isActive ? 'rgba(242, 198, 109, 0.16)' : 'rgba(255,255,255,0.04)',
                    border: `2px solid ${isActive ? '#F2C66D' : 'rgba(255,255,255,0.15)'}`,
                    opacity: isActive ? 1 : 0.45,
                  }}
                >
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#F2C66D' }}>ĐIỂM {it.n}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, marginBottom: 8 }}>{it.title}</div>
                  <div style={{ fontSize: 19, lineHeight: 1.4, color: '#E3D5BC' }}>{it.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (overlay.type === 'outro-card') {
    const content =
      overlay.mode === 'question'
        ? {
            tag: 'CÂU HỎI BÌNH LUẬN',
            title: 'Nếu Bồ Đề Tổ Sư dạy thêm 100 năm nữa...',
            body: 'Ngộ Không có còn phải đi cầu cứu trên đường thỉnh kinh không — hay vấn đề chưa bao giờ nằm ở sức mạnh?',
          }
        : overlay.mode === 'teaser'
        ? {
            tag: 'VIDEO TIẾP THEO',
            title: 'Lục Nhĩ Mi Hầu — Ai thật, ai giả?',
            body: 'Hai con khỉ giống nhau như đúc. Quan Âm, Ngọc Hoàng, Diêm Vương đều bó tay — con bị đánh chết hôm ấy thật ra là con nào?',
          }
        : {
            tag: 'CẢM ƠN CÁC BÁC ĐÃ XEM',
            title: 'Đăng ký kênh Văn Vẻ & bật chuông thông báo!',
            body: 'Hẹn gặp lại các bác trong số Tây Du Ký tiếp theo.',
          };

    return (
      <div style={{ ...baseWrapper, alignItems: 'flex-start', paddingTop: 110 }}>
        <div
          style={{
            ...panelStyle,
            padding: '34px 52px',
            maxWidth: 1120,
            textAlign: 'center',
            opacity: enter,
            transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
          }}
        >
          <div style={{ fontSize: 20, letterSpacing: 3, fontWeight: 800, color: '#F2C66D', marginBottom: 12 }}>
            {content.tag}
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, color: '#FFF8E7', lineHeight: 1.25 }}>
            {content.title}
          </div>
          <div style={{ marginTop: 16, fontSize: 24, color: '#E5D7BF', lineHeight: 1.45 }}>
            {content.body}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
