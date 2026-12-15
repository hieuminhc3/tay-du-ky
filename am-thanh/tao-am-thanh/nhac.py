import numpy as np, wave, sys, os
SR=44100; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
def midi(m): return 440*2**((m-69)/12)
def fftfilt(x,lo=None,hi=None):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones_like(f)
    if hi: g*=1/np.sqrt(1+(f/hi)**4)
    if lo: g*=1-1/np.sqrt(1+(f/lo)**4)
    return np.fft.irfft(X*g,len(x))
def pluck(f,d,bright=1.0):  # guzheng-ish additive pluck
    n=int(SR*d); tt=np.arange(n)/SR; x=np.zeros(n)
    for h in range(1,9):
        a=(1/h**1.1)*bright**(h-1); dec=1.2+h*1.1
        x+=a*np.sin(2*np.pi*f*h*tt*(1+0.0004*h))*np.exp(-dec*tt)
    vib=1+0.004*np.sin(2*np.pi*5.5*tt)*np.clip(tt-0.15,0,1)
    x=x*(1-np.exp(-tt*900)); return x
def bowed(f,d):  # erhu-ish
    n=int(SR*d); tt=np.arange(n)/SR
    ph=2*np.pi*np.cumsum(f*(1+0.006*np.sin(2*np.pi*5.8*tt)*np.clip(tt*3,0,1)))/SR
    x=sum((1/h)*np.sin(h*ph) for h in range(1,10))
    e=np.minimum(1,tt/0.12)*np.minimum(1,(d-tt)/0.15); return x*np.clip(e,0,1)*0.5
def pad(f,d):
    n=int(SR*d); tt=np.arange(n)/SR
    x=sum(np.sin(2*np.pi*f*r*tt+r) for r in (1,1.003,0.997,2.0))*0.25
    e=np.minimum(1,tt/1.2)*np.minimum(1,(d-tt)/1.2); return x*np.clip(e,0,1)
rng=np.random.default_rng(3)
def drum(f0,d,noise_amt=0.5,dec=7):
    n=int(SR*d); tt=np.arange(n)/SR; f=f0*np.exp(-6*tt)+f0*0.5
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-dec*tt)+fftfilt(rng.standard_normal(n),hi=900)*np.exp(-35*tt)*noise_amt
def block(d=0.12):
    n=int(SR*d); tt=np.arange(n)/SR; return (np.sin(2*np.pi*1150*tt)+0.5*np.sin(2*np.pi*1720*tt))*np.exp(-45*tt)
def cymbal(d=1.2):
    n=int(SR*d); tt=np.arange(n)/SR; return fftfilt(rng.standard_normal(n),lo=5000)*np.exp(-4*tt)*0.5
def put(buf,x,t,g=1.0):
    i=int(t*SR); j=min(len(buf),i+len(x)); buf[i:j]+=x[:j-i]*g
def write(name,L,R):
    m=max(np.abs(L).max(),np.abs(R).max()); L=L/m*0.85; R=R/m*0.85
    fade=int(SR*0.02); 
    for c in (L,R): c[:fade]*=np.linspace(0,1,fade); c[-fade:]*=np.linspace(1,0,fade)
    st=np.empty(len(L)*2,dtype=np.int16); st[0::2]=(L*32767).astype(np.int16); st[1::2]=(R*32767).astype(np.int16)
    with wave.open(f"{OUT}/{name}.wav",'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
def reverb(x,mix=0.25):
    ir_n=int(SR*1.8); tt=np.arange(ir_n)/SR; ir=rng.standard_normal(ir_n)*np.exp(-3.2*tt); ir[0]=0
    y=np.fft.irfft(np.fft.rfft(x,len(x)+ir_n)*np.fft.rfft(ir,len(x)+ir_n))[:len(x)]
    y=y/ (np.abs(y).max() or 1)*np.abs(x).max(); return x*(1-mix)+y*mix
# scales (pentatonic)
MINOR=[0,3,5,7,10]; MAJOR=[0,2,4,7,9]
def scale_note(root,scale,deg):
    o,i=divmod(deg,len(scale)); return root+12*o+scale[i]
def melody(bars,beats_per_bar,root,scale,density,rng,lo=0,hi=9):
    notes=[]; deg=rng.integers(lo+2,hi-2)
    phrase=[]
    for b in range(bars):
        if b%4==0 or not phrase:
            phrase=[]; t=0.0
            while t<beats_per_bar*2:
                dur=rng.choice([0.5,0.5,1,1,1.5,2]) if density>0.5 else rng.choice([1,1.5,2,3])
                step=rng.choice([-2,-1,-1,1,1,2,0,3,-3]); deg=int(np.clip(deg+step,lo,hi))
                phrase.append((t,dur,deg)); t+=dur
        base=(b%2)*beats_per_bar
        if b%4 in (0,2): notes+= [(b*beats_per_bar+(t-0)+0,dur,deg) for (t,dur,deg) in phrase if t<beats_per_bar] if b%4==0 else [(b*beats_per_bar+t-beats_per_bar,dur,deg) for (t,dur,deg) in phrase if t>=beats_per_bar]
        else: notes+= [(b*beats_per_bar+t- (0 if b%4==1 else beats_per_bar),dur,deg+ (0 if b%4==1 else -1)) for (t,dur,deg) in phrase if (t<beats_per_bar if b%4==1 else t>=beats_per_bar)]
    return notes
def track(name,bpm,bars,root,scale,style,seed):
    r=np.random.default_rng(seed); beat=60/bpm; bpb=4; dur=bars*bpb*beat+3
    L=np.zeros(int(SR*dur)); R=np.zeros_like(L)
    # drone / pad
    for b in range(0,bars,2):
        chord=[root-12, root-12+7] if scale is MINOR else [root-12,root-12+7,root+4-12]
        if b%8==4: chord=[c+(5 if scale is MINOR else 5) for c in chord]
        for c in chord:
            p=pad(midi(c),2*bpb*beat+1.2)*(0.32 if style!='epic' else 0.25); put(L,p,b*bpb*beat,1); put(R,p,b*bpb*beat,0.9)
    # ostinato
    if style in ('epic','adventure','tension'):
        pat={'epic':[0,0,2,0,3,0,2,1],'adventure':[0,2,4,2,1,3,4,2],'tension':[0,None,None,0,None,1,None,None]}[style]
        for b in range(bars):
            for k,dg in enumerate(pat):
                if dg is None: continue
                n=scale_note(root-12 if style!='adventure' else root,scale,dg)
                x=pluck(midi(n),beat*1.5,0.7)*(0.35 if style!='tension' else 0.45)
                pan=0.5+0.3*np.sin(k); put(L,x,(b*bpb+k*0.5)*beat,1-pan*0.6); put(R,x,(b*bpb+k*0.5)*beat,0.4+pan*0.6)
    # melody
    mel=melody(bars,bpb,root+12 if style!='reflective' else root+12,scale,0.7 if style in('epic','adventure') else 0.3,r)
    inst=bowed if style in ('epic','reflective','tension') else pluck
    for (tb,d,dg) in mel:
        if (tb//bpb)<2 and style!='reflective': continue  # intro
        f=midi(scale_note(root+ (0 if style!='adventure' else 12),scale,dg))
        x=inst(f,d*beat*(1.0 if inst is bowed else 2.0)) if inst is bowed else pluck(f,d*beat*2.2,1.0)
        g=0.42 if inst is bowed else 0.5
        put(L,x,tb*beat,g*0.9); put(R,x,tb*beat,g)
    # percussion
    for b in range(bars):
        t0=b*bpb*beat
        if style=='epic':
            for k,(pos,f0,g) in enumerate([(0,70,1),(1.5,90,.6),(2,70,.9),(3,110,.7),(3.5,110,.6)]):
                put(L,drum(f0,0.8),t0+pos*beat,g*0.9); put(R,drum(f0,0.8),t0+pos*beat,g*0.9)
            if b%4==0: c=cymbal(); put(L,c,t0,0.5); put(R,c,t0,0.5)
        elif style=='adventure':
            for pos in (0,2): put(L,drum(90,0.5,0.3),t0+pos*beat,0.6); put(R,drum(90,0.5,0.3),t0+pos*beat,0.6)
            for pos in (1,2.5,3,3.5): put(L,block(),t0+pos*beat,0.25); put(R,block(),t0+pos*beat,0.18)
        elif style=='tension':
            if b%2==0: put(L,drum(55,1.5,0.2,3),t0,0.9); put(R,drum(55,1.5,0.2,3),t0,0.9)
            put(L,drum(60,0.6,0.1),t0+2.5*beat,0.4); put(R,drum(60,0.6,0.1),t0+2.5*beat,0.4)
        elif style=='reflective':
            if b%4==0: c=cymbal(2.0); put(L,c,t0,0.15); put(R,c,t0,0.15)
    L=reverb(L,0.3); R=reverb(R,0.3)
    # loop crossfade-friendly: trim to bars and fade tail
    n=int(SR*bars*bpb*beat); write(name,L[:n],R[:n])
track('hung-trang',132,48,50,MINOR,'epic',11)      # D minor pentatonic, battle
track('phieu-luu',112,40,55,MAJOR,'adventure',22)  # G major pentatonic, playful journey
track('cang-thang',84,32,45,MINOR,'tension',33)    # A minor, tension
track('tram-lang',72,28,52,MAJOR,'reflective',44)  # E major, reflective
print('ok')
