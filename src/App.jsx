import React, { useState, useEffect } from "react";
import { Mail, Lock, User, MapPin, Briefcase, Camera, Heart, Feather, CheckCircle2, ArrowRight, LogOut } from "lucide-react";
import { supabase } from "./supabaseClient";

const C = {
  ink: "#1F1B18",
  paper: "#FBF6EF",
  card: "#FFFFFF",
  brass: "#B08D57",
  rose: "#9C6B63",
  muted: "#7A7168",
  line: "#E4DACB",
};

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&family=Courier+Prime:ital@0;1&display=swap');
`;

const FORM_STEPS = ["basics", "profession", "photo", "outlook", "letter", "review"];

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [authMode, setAuthMode] = useState("signup"); // signup | login
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState({
    full_name: "", age: "", gender: "", seeking_gender: "", city: "",
    profession: "", industry: "",
    photo_url: "", photoPreview: "",
    faith: "", looking_for: "",
    q_meaningful_relationship: "", q_five_years: "", q_non_negotiable: "",
    bio: "",
  });
  const [uploading, setUploading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
      if (data) setProfile(data);
    })();
  }, [session]);

  async function handleAuth(e) {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    if (authMode === "signup") {
      const { error } = await supabase.auth.signUp({ email: authEmail, password: authPassword });
      if (error) setAuthError(error.message);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
      if (error) setAuthError(error.message);
    }
    setAuthBusy(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setProfile(null);
  }

  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handlePhotoUpload(file) {
    if (!file || !session) return;
    setUploading(true);
    setSaveError("");
    const ext = file.name.split(".").pop();
    const path = `${session.user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("profile-photos").upload(path, file);
    if (error) {
      setSaveError("Couldn't upload photo: " + error.message);
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("profile-photos").getPublicUrl(path);
    updateForm("photo_url", data.publicUrl);
    updateForm("photoPreview", URL.createObjectURL(file));
    setUploading(false);
  }

  async function submitProfile() {
    setSaving(true);
    setSaveError("");
    const { error } = await supabase.from("profiles").upsert({
      id: session.user.id,
      full_name: form.full_name,
      age: form.age ? Number(form.age) : null,
      gender: form.gender,
      seeking_gender: form.seeking_gender,
      city: form.city,
      profession: form.profession,
      industry: form.industry,
      photo_url: form.photo_url,
      faith: form.faith,
      looking_for: form.looking_for,
      q_meaningful_relationship: form.q_meaningful_relationship,
      q_five_years: form.q_five_years,
      q_non_negotiable: form.q_non_negotiable,
      bio: form.bio,
      profile_complete: true,
    });
    setSaving(false);
    if (error) {
      setSaveError("Couldn't save your profile: " + error.message);
      return;
    }
    setProfile({ ...form, profile_complete: true });
  }

  if (loading) return <div style={{ background: C.paper, minHeight: "100vh" }} />;

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", background: C.paper, color: C.ink, minHeight: "100vh" }}>
      <style>{FONT_IMPORT}</style>

      <header style={{ padding: "1.5rem 1.25rem 1rem", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "1.4rem", letterSpacing: "0.01em" }}>
          Kindred
        </div>
        {session && (
          <button onClick={handleLogout} style={ghostBtn}>
            <LogOut size={13} /> Sign out
          </button>
        )}
      </header>

      {!session && (
        <AuthScreen
          authMode={authMode} setAuthMode={setAuthMode}
          authEmail={authEmail} setAuthEmail={setAuthEmail}
          authPassword={authPassword} setAuthPassword={setAuthPassword}
          authError={authError} authBusy={authBusy}
          handleAuth={handleAuth}
        />
      )}

      {session && profile?.profile_complete && (
        <WelcomeBack name={profile.full_name} />
      )}

      {session && !profile?.profile_complete && (
        <ProfileWizard
          stepIndex={stepIndex} setStepIndex={setStepIndex}
          form={form} updateForm={updateForm}
          uploading={uploading} handlePhotoUpload={handlePhotoUpload}
          saving={saving} saveError={saveError}
          submitProfile={submitProfile}
        />
      )}
    </div>
  );
}

function AuthScreen({ authMode, setAuthMode, authEmail, setAuthEmail, authPassword, setAuthPassword, authError, authBusy, handleAuth }) {
  return (
    <div style={{ padding: "2rem 1.25rem", maxWidth: "26rem", margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <Feather size={22} color={C.brass} style={{ marginBottom: "0.6rem" }} />
        <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "1.6rem", lineHeight: 1.3 }}>
          Introductions, not swipes.
        </div>
        <div style={{ color: C.muted, fontSize: "0.88rem", marginTop: "0.5rem" }}>
          A quieter place for people who are actually ready to meet someone.
        </div>
      </div>

      <form onSubmit={handleAuth} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <FieldWrap icon={Mail}>
          <input type="email" required placeholder="Email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} style={inputStyle} />
        </FieldWrap>
        <FieldWrap icon={Lock}>
          <input type="password" required minLength={6} placeholder="Password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} style={inputStyle} />
        </FieldWrap>
        {authError && <div style={{ color: C.rose, fontSize: "0.8rem" }}>{authError}</div>}
        <button type="submit" disabled={authBusy} style={primaryBtn}>
          {authBusy ? "One moment..." : authMode === "signup" ? "Create my account" : "Sign in"}
        </button>
      </form>

      <div style={{ textAlign: "center", marginTop: "1.2rem", fontSize: "0.85rem", color: C.muted }}>
        {authMode === "signup" ? "Already have an account?" : "New here?"}{" "}
        <button onClick={() => setAuthMode(authMode === "signup" ? "login" : "signup")} style={linkBtn}>
          {authMode === "signup" ? "Sign in" : "Create an account"}
        </button>
      </div>
    </div>
  );
}

function WelcomeBack({ name }) {
  return (
    <div style={{ padding: "3rem 1.25rem", textAlign: "center", maxWidth: "26rem", margin: "0 auto" }}>
      <CheckCircle2 size={28} color={C.brass} style={{ marginBottom: "0.8rem" }} />
      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "1.3rem" }}>
        Welcome back, {name || "friend"}.
      </div>
      <div style={{ color: C.muted, fontSize: "0.88rem", marginTop: "0.6rem", lineHeight: 1.6 }}>
        Your introduction is complete. Browsing and matching are opening soon —
        we're taking care to build that part properly too.
      </div>
    </div>
  );
}

function ProfileWizard({ stepIndex, setStepIndex, form, updateForm, uploading, handlePhotoUpload, saving, saveError, submitProfile }) {
  const step = FORM_STEPS[stepIndex];
  const next = () => setStepIndex((i) => Math.min(i + 1, FORM_STEPS.length - 1));
  const back = () => setStepIndex((i) => Math.max(i - 1, 0));

  return (
    <div style={{ maxWidth: "28rem", margin: "0 auto", padding: "1.5rem 1.25rem 3rem" }}>
      <div style={{ display: "flex", gap: "3px", marginBottom: "1.5rem" }}>
        {FORM_STEPS.map((_, i) => (
          <div key={i} style={{ flex: 1, height: "3px", borderRadius: "2px", background: i <= stepIndex ? C.brass : C.line }} />
        ))}
      </div>

      {step === "basics" && (
        <StepCard title="A little about you" sub="The essentials — nothing you wouldn't say at a dinner party.">
          <Field label="Full name" icon={User}><input value={form.full_name} onChange={(e) => updateForm("full_name", e.target.value)} style={inputStyle} placeholder="Your name" /></Field>
          <Field label="Age" icon={User}><input type="number" value={form.age} onChange={(e) => updateForm("age", e.target.value)} style={inputStyle} placeholder="Age" /></Field>
          <Field label="I am" icon={User}>
            <Chips options={["Man", "Woman"]} value={form.gender} onChange={(v) => updateForm("gender", v)} />
          </Field>
          <Field label="Looking for" icon={Heart}>
            <Chips options={["Man", "Woman"]} value={form.seeking_gender} onChange={(v) => updateForm("seeking_gender", v)} />
          </Field>
          <Field label="City" icon={MapPin}><input value={form.city} onChange={(e) => updateForm("city", e.target.value)} style={inputStyle} placeholder="e.g. Lagos" /></Field>
          <NavRow onNext={next} nextDisabled={!form.full_name || !form.age || !form.gender || !form.seeking_gender} />
        </StepCard>
      )}

      {step === "profession" && (
        <StepCard title="What you do" sub="Kindred is for people building real, established lives.">
          <Field label="Profession" icon={Briefcase}><input value={form.profession} onChange={(e) => updateForm("profession", e.target.value)} style={inputStyle} placeholder="e.g. Civil Engineer" /></Field>
          <Field label="Industry" icon={Briefcase}><input value={form.industry} onChange={(e) => updateForm("industry", e.target.value)} style={inputStyle} placeholder="e.g. Construction" /></Field>
          <NavRow onBack={back} onNext={next} nextDisabled={!form.profession} />
        </StepCard>
      )}

      {step === "photo" && (
        <StepCard title="A photo of you" sub="Just one, to start. Clear and recent is all that matters.">
          <label style={photoUpload}>
            {form.photoPreview ? (
              <img src={form.photoPreview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "10px" }} />
            ) : (
              <>
                <Camera size={22} color={C.muted} />
                <span style={{ fontSize: "0.8rem", color: C.muted, marginTop: "0.4rem" }}>{uploading ? "Uploading..." : "Tap to choose a photo"}</span>
              </>
            )}
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => e.target.files[0] && handlePhotoUpload(e.target.files[0])} />
          </label>
          <NavRow onBack={back} onNext={next} nextDisabled={!form.photo_url || uploading} />
        </StepCard>
      )}

      {step === "outlook" && (
        <StepCard title="Your outlook" sub="This helps us understand what matters to you.">
          <Field label="Faith / values" icon={Heart}><input value={form.faith} onChange={(e) => updateForm("faith", e.target.value)} style={inputStyle} placeholder="Optional, but helps with matching" /></Field>
          <Field label="I'm looking for" icon={Heart}>
            <Chips options={["Marriage", "A serious relationship"]} value={form.looking_for} onChange={(v) => updateForm("looking_for", v)} />
          </Field>
          <NavRow onBack={back} onNext={next} nextDisabled={!form.looking_for} />
        </StepCard>
      )}

      {step === "letter" && (
        <StepCard title="Write a little" sub="Three honest prompts. This is what people will actually read.">
          <LetterField label="What does a meaningful relationship look like to you?" value={form.q_meaningful_relationship} onChange={(v) => updateForm("q_meaningful_relationship", v)} />
          <LetterField label="Where do you see your life in five years?" value={form.q_five_years} onChange={(v) => updateForm("q_five_years", v)} />
          <LetterField label="What's one thing you're not willing to compromise on?" value={form.q_non_negotiable} onChange={(v) => updateForm("q_non_negotiable", v)} />
          <NavRow onBack={back} onNext={next} nextDisabled={!form.q_meaningful_relationship || !form.q_five_years || !form.q_non_negotiable} />
        </StepCard>
      )}

      {step === "review" && (
        <StepCard title="Your introduction" sub="Here's what people will see. Ready to send it?">
          <div style={letterCard}>
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "1.1rem" }}>{form.full_name}, {form.age}</div>
            <div style={{ color: C.muted, fontSize: "0.82rem", marginTop: "2px" }}>{form.profession} · {form.city}</div>
            <div style={{ fontFamily: "'Courier Prime', monospace", fontSize: "0.85rem", marginTop: "0.9rem", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              "{form.q_meaningful_relationship}"
            </div>
          </div>
          {saveError && <div style={{ color: C.rose, fontSize: "0.8rem", marginTop: "0.8rem" }}>{saveError}</div>}
          <NavRow onBack={back} onNext={submitProfile} nextLabel={saving ? "Sending..." : "Send my introduction"} nextDisabled={saving} />
        </StepCard>
      )}
    </div>
  );
}

function StepCard({ title, sub, children }) {
  return (
    <div>
      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "1.3rem" }}>{title}</div>
      <div style={{ color: C.muted, fontSize: "0.85rem", margin: "0.3rem 0 1.2rem" }}>{sub}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>{children}</div>
    </div>
  );
}

function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <div style={{ fontSize: "0.75rem", color: C.muted, marginBottom: "0.3rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
        <Icon size={12} /> {label}
      </div>
      {children}
    </div>
  );
}

function LetterField({ label, value, onChange }) {
  return (
    <div>
      <div style={{ fontSize: "0.85rem", marginBottom: "0.4rem", fontWeight: 600 }}>{label}</div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        style={{ ...inputStyle, fontFamily: "'Courier Prime', monospace", resize: "vertical" }}
        placeholder="Write from the heart..."
      />
    </div>
  );
}

function FieldWrap({ icon: Icon, children }) {
  return (
    <div style={{ position: "relative" }}>
      <Icon size={15} color={C.muted} style={{ position: "absolute", left: "0.8rem", top: "50%", transform: "translateY(-50%)" }} />
      <div style={{ paddingLeft: "1.9rem" }}>{children}</div>
    </div>
  );
}

function Chips({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", gap: "0.5rem" }}>
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onChange(opt)} style={value === opt ? chipActive : chip}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function NavRow({ onBack, onNext, nextDisabled, nextLabel }) {
  return (
    <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.5rem" }}>
      {onBack && <button onClick={onBack} style={ghostBtn}>Back</button>}
      <button onClick={onNext} disabled={nextDisabled} style={{ ...primaryBtn, opacity: nextDisabled ? 0.5 : 1, flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
        {nextLabel || "Continue"} {!nextLabel && <ArrowRight size={15} />}
      </button>
    </div>
  );
}

const inputStyle = { width: "100%", border: `1px solid ${C.line}`, borderRadius: "8px", padding: "0.65rem 0.8rem", fontSize: "0.9rem", fontFamily: "inherit", background: C.card, color: C.ink };
const primaryBtn = { background: C.ink, color: C.paper, border: "none", borderRadius: "8px", padding: "0.75rem 1.2rem", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer", width: "100%" };
const ghostBtn = { background: "none", border: `1px solid ${C.line}`, color: C.muted, borderRadius: "8px", padding: "0.7rem 1rem", fontSize: "0.85rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.3rem" };
const linkBtn = { background: "none", border: "none", color: C.brass, fontWeight: 600, cursor: "pointer", fontSize: "0.85rem", padding: 0 };
const chip = { flex: 1, padding: "0.6rem", borderRadius: "8px", border: `1px solid ${C.line}`, background: C.card, color: C.ink, fontSize: "0.85rem", cursor: "pointer" };
const chipActive = { ...chip, background: C.ink, color: C.paper, borderColor: C.ink };
const photoUpload = { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "12rem", border: `1.5px dashed ${C.line}`, borderRadius: "10px", cursor: "pointer", overflow: "hidden", background: C.card };
const letterCard = { background: C.card, border: `1px solid ${C.line}`, borderRadius: "10px", padding: "1.1rem", position: "relative" };
