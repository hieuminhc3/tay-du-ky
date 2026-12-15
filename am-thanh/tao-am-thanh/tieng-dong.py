import numpy as np, wave, os, sys
SR=44100
OUT=sys.argv[1]
rng=np.random.default_rng(7)
def t(d): return np.arange(int(SR*d))/SR
def env(n,a=0.005,r=None,curve=4.0):
    x=np.ones(n); na=max(1,int(a*SR)); x[:na]=np.linspace(0,1,na)
    tt=np.arange(n)/n; x*=np.exp(-curve*tt) if r is None else 1
    return x
def lp(x,cut):  # one-pole lowpass, vectorized-ish via cumulative filter (loop in chunks ok)
    a=np.exp(-2*np.pi*cut/SR); y=np.empty_like(x); s=0.0
    for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
    return y
def lp_fast(x,cut):
    # 2x one-pole using scipy-free approach: FFT brickwall-ish smooth
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR)
    X*=1/np.sqrt(1+(f/cut)**4); return np.fft.irfft(X,len(x))
def hp_fast(x,cut):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR)
    X*=1-1/np.sqrt(1+(f/cut)**4); return np.fft.irfft(X,len(x))
def bp_sweep(noise,f0,f1,q=3):
    # time-varying bandpass via STFT frames
    n=len(noise); hop=512; win=2048; out=np.zeros(n+win); w=np.hanning(win)
    fr=np.fft.rfftfreq(win,1/SR)
    for k,st in enumerate(range(0,n,hop)):
        seg=noise[st:st+win]
        if len(seg)<win: seg=np.pad(seg,(0,win-len(seg)))
        p=st/n; fc=f0*(f1/f0)**p
        g=np.exp(-((np.log2(np.maximum(fr,1)/fc))**2)*q)
        out[st:st+win]+=np.fft.irfft(np.fft.rfft(seg*w)*g,win)*w
    return out[:n]/ (win/hop/1.5)
def norm(x,peak=0.9):
    m=np.max(np.abs(x)) or 1; return x/m*peak
def save(name,x,peak=0.9):
    x=norm(x,peak); fade=int(0.004*SR); x[-fade:]*=np.linspace(1,0,fade)
    os.makedirs(os.path.dirname(f"{OUT}/{name}"),exist_ok=True)
    with wave.open(f"{OUT}/{name}.wav",'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x*32767).astype(np.int16).tobytes())
def noise(d): return rng.standard_normal(int(SR*d))
# ---------- SFX ----------
def whoosh(d=0.55,f0=300,f1=2400,name='sfx/whoosh'):
    n=noise(d); x=bp_sweep(n,f0,f1,2.5); tt=t(d)[:len(x)]
    e=np.sin(np.pi*np.clip(tt/d,0,1))**1.6; save(name,x*e,0.7)
whoosh()
whoosh(0.28,600,3200,'sfx/swish')          # quick weapon swing
whoosh(1.3,180,1400,'sfx/cloud-fly')       # can dau van
def suck():
    d=0.9; n=noise(d); x=bp_sweep(n,200,4000,3); tt=t(d)[:len(x)]
    e=(tt/d)**2.2; e[-int(0.05*SR):]*=np.linspace(1,0,int(0.05*SR)); save('sfx/suck',x*e,0.75)
suck()
def clash():
    d=1.1; tt=t(d); x=np.zeros_like(tt)
    for f,dec,a in [(1870,6,1),(2730,8,.7),(3920,10,.5),(5210,12,.35),(1240,5,.6),(6650,16,.25)]:
        x+=a*np.sin(2*np.pi*f*tt+rng.random()*6)*np.exp(-dec*tt)
    tr=hp_fast(noise(d),2500)*np.exp(-60*tt); save('sfx/clash',x*0.6+tr*0.8,0.85)
clash()
def hit():
    d=0.35; tt=t(d); f=150*np.exp(-12*tt)+50
    body=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-14*tt)
    click=lp_fast(noise(d),3000)*np.exp(-90*tt); save('sfx/hit',body+click*0.7,0.9)
hit()
def boom():
    d=1.6; tt=t(d); f=90*np.exp(-3*tt)+32
    body=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-2.6*tt)
    rumble=lp_fast(noise(d),220)*np.exp(-2.2*tt)*1.5; crack=hp_fast(noise(d),1500)*np.exp(-40*tt)*0.5
    save('sfx/boom',body+rumble+crack,0.95)
boom()
def poof():
    d=0.6; tt=t(d); x=lp_fast(noise(d),1200)*np.exp(-7*tt)*(1-np.exp(-200*tt))
    f=520*np.exp(-6*tt)+140; tone=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-9*tt)*0.4
    save('sfx/poof',x+tone,0.8)
poof()
def pop():
    d=0.18; tt=t(d); f=380+1400*tt/d
    save('sfx/pop',np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-18*tt),0.6)
pop()
def bell(name,freqs,d,dec=1.6,peak=0.7):
    tt=t(d); x=np.zeros_like(tt)
    for f0 in freqs:
        for r,a,k in [(1,1,1),(2.76,.45,1.8),(5.4,.25,2.6),(8.9,.12,3.5)]:
            x+=a*np.sin(2*np.pi*f0*r*tt)*np.exp(-dec*k*tt)
    x*=1-np.exp(-400*tt); save(name,x,peak)
bell('sfx/sparkle',[1568,2093,2637],1.6,2.2,0.5)
bell('sfx/ding',[880],1.8,1.4,0.6)
def gong():
    d=4.5; tt=t(d); x=np.zeros_like(tt)
    for f,dec,a in [(98,0.7,1),(147.5,0.9,.6),(203,1.0,.5),(281,1.3,.4),(342,1.5,.3),(415,1.8,.25),(530,2.2,.18)]:
        bend=1+0.015*np.exp(-2*tt); x+=a*np.sin(2*np.pi*np.cumsum(f*bend)/SR)*np.exp(-dec*tt)
    x*=(1-np.exp(-60*tt)); x+=hp_fast(noise(d),800)*np.exp(-12*tt)*0.15; save('sfx/gong',x,0.85)
gong()
def taiko(d=0.9,f0=110,name=None,save_=True):
    tt=t(d); f=f0*np.exp(-5*tt)+f0*0.5
    x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-6*tt)+lp_fast(noise(d),600)*np.exp(-30*tt)*0.6
    if save_: save(name,x,0.9)
    return x
taiko(name='sfx/drum')
def thunder():
    d=2.4; tt=t(d); crack=hp_fast(noise(d),900)*np.exp(-9*tt)
    for k in range(6):
        st=int(SR*rng.uniform(0,0.25)); crack[st:st+400]*=3
    roll=lp_fast(noise(d),180)*np.exp(-1.6*tt)*(1-np.exp(-20*tt))*2.2
    save('sfx/thunder',crack*0.7+roll,0.95)
thunder()
def fire():
    d=3.0; tt=t(d); base=lp_fast(noise(d),700)*0.5
    cr=np.zeros_like(tt)
    for k in range(90):
        st=rng.integers(0,len(tt)-600); cr[st:st+600]+=hp_fast(noise(600/SR),2000)*np.exp(-np.arange(600)/80)*rng.uniform(.3,1)
    roar=lp_fast(noise(d),250)*1.2*(0.8+0.2*np.sin(2*np.pi*1.3*tt))
    x=base+cr*0.6+roar; n=int(0.3*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n)
    save('sfx/fire',x,0.8)
fire()
def rain():
    d=3.0; x=hp_fast(noise(d),1500)*0.4+lp_fast(noise(d),900)*0.3
    n=int(0.3*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n); save('sfx/rain',x,0.6)
rain()
def spin():
    d=1.2; tt=t(d); am=0.6+0.4*np.sin(2*np.pi*14*tt)
    x=bp_sweep(noise(d),1800,2600,6)*am; x+=0.3*np.sin(2*np.pi*2400*tt)*am
    x*=np.sin(np.pi*tt/d); save('sfx/spin',x,0.6)
spin()
def scribble():
    d=1.2; tt=t(d); x=bp_sweep(noise(d),2500,3500,4)*(0.5+0.5*np.abs(np.sin(2*np.pi*5*tt)))
    save('sfx/scribble',x,0.5)
scribble()
def zap():
    d=0.7; tt=t(d); x=np.sign(np.sin(2*np.pi*(900-700*tt/d)*tt))*np.exp(-5*tt)*0.4+hp_fast(noise(d),2500)*np.exp(-8*tt)
    save('sfx/zap',x,0.7)
zap()
def sad():
    d=1.4; tt=t(d); f=np.where(tt<0.45,440,np.where(tt<0.9,415,392))
    x=np.sin(2*np.pi*np.cumsum(f)/SR)*0.6+0.25*np.sin(2*np.pi*np.cumsum(f*2)/SR)
    x*=np.exp(-1.2*tt)*(1-np.exp(-80*tt)); save('sfx/sad-trombone',x,0.5)
sad()
def boing():
    d=0.6; tt=t(d); f=220+180*np.sin(2*np.pi*9*tt)*np.exp(-5*tt)
    save('sfx/boing',np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-5*tt),0.55)
boing()
print('sfx done')
