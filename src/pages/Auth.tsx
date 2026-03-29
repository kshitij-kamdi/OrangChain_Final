import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Eye, EyeOff, AlertCircle, Leaf, Truck, ShoppingBag, ArrowRight } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendEmailVerification, signOut } from 'firebase/auth';

const ROLES = [
  { id: 'farmer', label: 'Farmer', icon: Leaf },
  { id: 'transporter', label: 'Transporter', icon: Truck },
  { id: 'buyer', label: 'Buyer', icon: ShoppingBag }
];

interface AuthProps {
  onSuccess: (role: string) => void;
}

const Auth = ({ onSuccess }: AuthProps) => {
  const [isLogin, setIsLogin]       = useState(true);
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [name, setName]             = useState('');
  const [role, setRole]             = useState('farmer');
  const [mobile, setMobile]         = useState('');
  const [location, setLocation]     = useState('');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [rememberDevice, setRememberDevice] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !agreeTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const fbUser = userCredential.user;
        
        await fbUser.reload();
        if (!fbUser.emailVerified) {
          await signOut(auth);
          setVerificationEmail(fbUser.email || email);
          setShowVerification(true);
          return;
        }

        const token = await fbUser.getIdToken();
        
        let userData: any = {
          id: fbUser.uid,
          name: fbUser.displayName || email,
          email: fbUser.email || email,
          role: 'farmer'
        };

        if (fbUser.displayName) {
          try {
            const parsed = JSON.parse(fbUser.displayName);
            if (parsed.name) userData.name = parsed.name;
            if (parsed.role) userData.role = parsed.role;
          } catch {
            userData.name = fbUser.displayName;
          }
        }

        // Maintain compatibility with existing role state
        login(userData, token);
        onSuccess(userData.role);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const fbUser = userCredential.user;
        
        const profileData = { name, role, mobile, location };
        await updateProfile(fbUser, { displayName: JSON.stringify(profileData) });
        
        await sendEmailVerification(fbUser);
        await signOut(auth);
        
        setVerificationEmail(email);
        setShowVerification(true);
      }
    } catch (err: any) {
      if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(err.code)) {
        setError('Email or password is incorrect');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('User already exists. Please sign in');
      } else {
        setError(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setError('Google sign-in is not configured in this environment yet.');
  };

  const GoogleIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );

  const inputClass = {
    width: '100%',
    padding: '0.85rem 1rem',
    backgroundColor: '#eff4fa',
    border: 'none',
    borderRadius: '8px',
    color: '#1e293b',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box' as const,
    fontWeight: 500,
  };
  
  const labelClass = {
    display: 'block',
    fontSize: '0.8rem',
    fontWeight: 600,
    color: '#334155',
    marginBottom: '0.4rem',
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#f1f5f9', fontFamily: '"Inter", "Outfit", system-ui, sans-serif' }}>
      
      {/* LEFT PANEL */}
      <div style={{
        flex: isLogin ? '1' : '0.8',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '3rem 4rem',
        position: 'relative',
        backgroundColor: '#fdfdfd',
        overflow: 'hidden',
        borderRight: '1px solid #e2e8f0',
      }}>
        {/* Background Image Overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: isLogin 
            ? 'url(https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1200&q=80)' 
            : 'url(https://images.unsplash.com/photo-1625244724120-1fd1d34d00f6?auto=format&fit=crop&w=1200&q=80)',
          backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.25, zIndex: 0
        }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.4) 100%)', zIndex: 0 }} />
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '4rem' }}>
            <div style={{ width: '40px', height: '40px', background: '#ea580c', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Leaf size={24} color="white" />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px', margin: 0 }}>OrangeChain</h1>
          </div>

          {/* Hero Content */}
          {isLogin ? (
            <div style={{ maxWidth: '460px' }}>
              <h2 style={{ fontSize: '3.5rem', fontWeight: 800, lineHeight: 1.1, marginBottom: '1.5rem', color: '#111827', letterSpacing: '-1px' }}>
                Empowering the <br />
                <span style={{ color: '#ea580c' }}>Next Generation</span> <br />
                of Indian <br />
                Agriculture.
              </h2>
              <p style={{ fontSize: '1.1rem', color: '#52525b', lineHeight: 1.6, fontWeight: 500, marginBottom: '3rem' }}>
                The ultimate blockchain-powered dashboard for orange farmers across Nagpur and beyond. Real-time pricing, direct logistics, and secure payments.
              </p>
              
              <div style={{ display: 'flex', gap: '1.5rem', marginTop: '2rem' }}>
                <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', flex: 1, border: '1px solid #f1f5f9' }}>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginBottom: '0.5rem' }}>Live Market Rate</p>
                  <p style={{ fontSize: '1.5rem', fontWeight: 800, color: '#16a34a', margin: 0 }}>₹42,500 <span style={{fontSize:'0.9rem', color:'#94a3b8', fontWeight: 500}}>/ton</span></p>
                </div>
                <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', flex: 1, border: '1px solid #f1f5f9' }}>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginBottom: '0.5rem' }}>Active Shipments</p>
                  <p style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0284c7', margin: 0 }}>1,248</p>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ maxWidth: '460px' }}>
              <h2 style={{ fontSize: '3.5rem', fontWeight: 800, lineHeight: 1.1, marginBottom: '1.5rem', color: '#111827', letterSpacing: '-1px' }}>
                Revolutionizing <br />
                <span style={{ color: '#16a34a' }}>Indian <br /> Agriculture</span> <br />
                Through Trust.
              </h2>
              <p style={{ fontSize: '1.1rem', color: '#52525b', lineHeight: 1.6, fontWeight: 500, marginBottom: '3rem' }}>
                Join the blockchain-powered ecosystem connecting farmers directly to global markets and secure logistics.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ display: 'flex' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#cbd5e1', border: '2px solid white', zIndex: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow:'hidden' }}>
                    <img src="https://i.pravatar.cc/100?img=11" alt="avatar" style={{width:'100%', height:'100%', objectFit:'cover'}}/>
                  </div>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#cbd5e1', border: '2px solid white', zIndex: 2, marginLeft: '-12px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow:'hidden' }}>
                    <img src="https://i.pravatar.cc/100?img=12" alt="avatar" style={{width:'100%', height:'100%', objectFit:'cover'}}/>
                  </div>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#cbd5e1', border: '2px solid white', zIndex: 1, marginLeft: '-12px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow:'hidden' }}>
                    <img src="https://i.pravatar.cc/100?img=33" alt="avatar" style={{width:'100%', height:'100%', objectFit:'cover'}}/>
                  </div>
                </div>
                <p style={{ fontSize: '0.9rem', color: '#475569', fontWeight: 500, margin: 0 }}>
                  Joined by <strong style={{ color: '#0f172a' }}>12k+</strong> active farmers across India
                </p>
              </div>
            </div>
          )}
        </div>

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '2rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Shield size={16} color="#475569" />
              <span style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>Secured by Blockchain Identity</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>© 2024 OrangeChain India. All rights reserved.</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8', cursor: 'pointer' }}>Privacy Policy</span>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8', cursor: 'pointer' }}>Terms of Service</span>
            {!isLogin && <span style={{ fontSize: '0.75rem', color: '#94a3b8', cursor: 'pointer' }}>Contact Support</span>}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div style={{ flex: isLogin ? '1' : '1.2', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{ 
          width: '100%', 
          maxWidth: isLogin ? '440px' : '560px', 
          padding: isLogin ? '3rem' : '2.5rem', 
          background: 'white', 
          borderRadius: '24px', 
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.05)',
        }}>
          {showVerification ? (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ width: '64px', height: '64px', background: '#fff7ed', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                <Shield size={32} color="#ea580c" />
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b', marginBottom: '1rem' }}>Verify your email</h3>
              <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2.5rem' }}>
                We have sent you a verification email to <strong style={{ color: '#1e293b' }}>{verificationEmail}</strong>.
              </p>
              <button 
                type="button"
                onClick={() => { setShowVerification(false); setIsLogin(true); setPassword(''); }} 
                style={{ width: '100%', padding: '1rem', backgroundColor: '#ea580c', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Log In
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.75rem', marginBottom: '1.5rem', color: '#dc2626' }}>
                  <AlertCircle size={16} /><span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{error}</span>
                </div>
              )}

              {isLogin ? (
                /* ---------------- LOGIN FORM ---------------- */
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>Welcome Back</h2>
                  <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '2rem' }}>Access your OrangeChain Pro portal</p>
                  
                  <button 
                    onClick={handleGoogleSignIn}
                    style={{ width: '100%', padding: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', cursor: 'pointer', fontWeight: 600, color: '#1e293b', fontSize: '0.95rem' }}
                  >
                    <GoogleIcon /> Continue with Google
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', margin: '1.5rem 0' }}>
                    <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
                    <span style={{ padding: '0 1rem', fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.5px' }}>OR WITH EMAIL</span>
                    <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
                  </div>

                  <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1.25rem' }}>
                      <label style={labelClass}>Farmer ID / Email</label>
                      <input type="email" placeholder="FC-XXXXXX-Nagpur" value={email} onChange={e => setEmail(e.target.value)} required style={inputClass} />
                    </div>
                    
                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <label style={labelClass}>Password</label>
                        <span style={{ fontSize: '0.8rem', color: '#ea580c', fontWeight: 600, cursor: 'pointer' }}>Forgot?</span>
                      </div>
                      <div style={{ position: 'relative' }}>
                        <input type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={inputClass} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}>
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
                      <div 
                        onClick={() => setRememberDevice(!rememberDevice)}
                        style={{ width: '18px', height: '18px', borderRadius: '4px', background: rememberDevice ? '#ea580c' : '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                      >
                        {rememberDevice && <span style={{ color: 'white', fontSize: '12px' }}>✓</span>}
                      </div>
                      <span style={{ fontSize: '0.85rem', color: '#475569', cursor: 'pointer' }} onClick={() => setRememberDevice(!rememberDevice)}>Remember device for 30 days</span>
                    </div>

                    <button type="submit" disabled={loading} style={{ width: '100%', padding: '1rem', backgroundColor: loading ? '#f9a8d4' : '#ea580c', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer' }}>
                      {loading ? 'Connecting...' : 'Sign In to Portal'}
                    </button>
                  </form>

                  <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#64748b', textAlign: 'center', fontWeight: 500 }}>
                    New to the harvest?{' '}
                    <span onClick={() => { setIsLogin(false); setError(''); }} style={{ color: '#ea580c', fontWeight: 700, cursor: 'pointer' }}>
                      Create an Account
                    </span>
                  </p>
                </div>
              ) : (
                /* ---------------- REGISTER FORM ---------------- */
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', marginBottom: '1.5rem' }}>Create Your Account</h2>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', marginBottom: '0.75rem', textTransform: 'uppercase' }}>CHOOSE YOUR ROLE</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                      {ROLES.map(({ id, label, icon: Icon }) => {
                        const isSelected = role === id;
                        return (
                          <div 
                            key={id}
                            onClick={() => setRole(id)}
                            style={{ 
                              border: isSelected ? '2px solid #ea580c' : '1px solid #e2e8f0', 
                              backgroundColor: isSelected ? '#fff7ed' : 'white',
                              borderRadius: '12px', padding: '1rem 0.5rem', 
                              display: 'flex', flexDirection: 'column', alignItems: 'center', 
                              gap: '0.5rem', cursor: 'pointer', transition: 'all 0.2s'
                            }}
                          >
                            <Icon size={20} color={isSelected ? '#9a3412' : '#64748b'} />
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: isSelected ? '#9a3412' : '#475569' }}>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ flex: 1 }}>
                        <label style={{...labelClass, color: '#64748b'}}>Full Name</label>
                        <input type="text" placeholder="Arjun Sharma" value={name} onChange={e => setName(e.target.value)} required style={{...inputClass, backgroundColor: 'white', border: '1px solid #e2e8f0'}} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{...labelClass, color: '#64748b'}}>Mobile Number</label>
                        <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                          <div style={{ background: '#f1f5f9', padding: '0.85rem', fontWeight: 600, color: '#475569', borderRight: '1px solid #e2e8f0' }}>+91</div>
                          <input type="tel" placeholder="98765 43210" value={mobile} onChange={e => setMobile(e.target.value)} required style={{ ...inputClass, backgroundColor: 'white', borderRadius: 0, border: 'none' }} />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ flex: 1 }}>
                        <label style={{...labelClass, color: '#64748b'}}>Location / Mandi Area</label>
                        <input type="text" placeholder="Nashik, Maharashtra" value={location} onChange={e => setLocation(e.target.value)} required style={{...inputClass, backgroundColor: 'white', border: '1px solid #e2e8f0'}} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                      <div style={{ flex: 1 }}>
                        <label style={{...labelClass, color: '#64748b'}}>Email Address</label>
                        <input type="email" placeholder="arjun@example.com" value={email} onChange={e => setEmail(e.target.value)} required style={{...inputClass, backgroundColor: 'white', border: '1px solid #e2e8f0'}} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{...labelClass, color: '#64748b'}}>Password</label>
                        <div style={{ position: 'relative' }}>
                          <input type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{...inputClass, backgroundColor: 'white', border: '1px solid #e2e8f0'}} />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}>
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '2rem' }}>
                      <div 
                        onClick={() => setAgreeTerms(!agreeTerms)}
                        style={{ marginTop: '2px', flexShrink: 0, width: '18px', height: '18px', borderRadius: '4px', background: agreeTerms ? '#ea580c' : 'white', border: agreeTerms ? 'none' : '1px solid #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                      >
                        {agreeTerms && <span style={{ color: 'white', fontSize: '12px' }}>✓</span>}
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', lineHeight: 1.5 }}>
                        I agree to the <span style={{ color: '#ea580c', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}>Terms of Service</span> and <span style={{ color: '#ea580c', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}>Privacy Policy</span> of OrangeChain India.
                      </span>
                    </div>

                    <button type="submit" disabled={loading} style={{ width: '100%', padding: '1rem', backgroundColor: loading ? '#f9a8d4' : '#ea580c', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '1.05rem', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                      {loading ? 'Processing...' : <>Get Started with OrangeChain <ArrowRight size={18} /></>}
                    </button>
                  </form>

                  <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#64748b', textAlign: 'center', fontWeight: 500 }}>
                    Already have an account?{' '}
                    <span onClick={() => { setIsLogin(true); setError(''); }} style={{ color: '#16a34a', fontWeight: 700, cursor: 'pointer' }}>
                      Log In
                    </span>
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
