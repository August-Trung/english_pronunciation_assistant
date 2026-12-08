<template>
  <v-container fluid class="fill-height bg-grey-lighten-4 pa-4 d-flex align-center justify-center">
    <div class="w-100 pa-2 text-center" style="max-width: 440px;">
      <!-- Dual-Mode Sign-In Card -->
      <v-card
        :variant="loginMode === 'student' ? 'flat' : 'elevated'"
        :elevation="loginMode === 'student' ? 0 : 2"
        :rounded="loginMode === 'student' ? 'xl' : 'lg'"
        :class="loginMode === 'student' ? 'kids-card pa-5 pa-sm-6 bg-white text-left' : 'pa-5 pa-sm-6 bg-white border text-left'"
      >
        <!-- Mode Segmented Toggle -->
        <v-btn-toggle
          v-model="loginMode"
          mandatory
          divided
          rounded="lg"
          :color="loginMode === 'student' ? 'purple-darken-3' : 'primary'"
          density="comfortable"
          class="w-100 mb-5 border"
          @update:model-value="loginError = ''"
        >
          <v-btn
            value="student"
            class="flex-grow-1 text-none font-weight-bold"
            prepend-icon="mdi-school-outline"
          >
            I'm a Student
          </v-btn>
          <v-btn
            value="staff"
            class="flex-grow-1 text-none font-weight-bold"
            prepend-icon="mdi-shield-account-outline"
          >
            Teacher / Admin
          </v-btn>
        </v-btn-toggle>

        <!-- Shared Error Alert -->
        <v-alert
          v-if="loginError"
          type="error"
          variant="tonal"
          density="compact"
          class="mb-4 text-caption"
          closable
          @click:close="loginError = ''"
        >
          {{ loginError }}
        </v-alert>

        <!-- Student Mode -->
        <div v-if="loginMode === 'student'">
          <div class="text-center mb-5">
            <img
              src="/assets/kids/mascot-buddy-duo.svg"
              alt="FLUENT Kids Mascot"
              height="76"
              class="d-inline-block mb-2"
            />
            <h1 class="text-h5 font-weight-black text-purple-darken-3 tracking-tight">
              FLUENT Kids
            </h1>
            <p class="text-body-2 text-grey-darken-1 font-weight-bold mb-0">
              Ready to practice English?
            </p>
          </div>

          <v-btn
            color="purple-darken-3"
            variant="outlined"
            block
            height="48"
            rounded="pill"
            prepend-icon="mdi-google"
            class="font-weight-bold text-none text-body-1"
            :loading="isGoogleLoading"
            @click="handleGoogleSignIn"
          >
            Sign in with Google
          </v-btn>

          <div class="d-flex align-center my-4 ga-2">
            <v-divider />
            <span class="text-caption text-grey-darken-1 font-weight-bold text-no-wrap" style="font-size: 11px;">
              OR START AS A GUEST
            </span>
            <v-divider />
          </div>

          <v-form @submit.prevent="submitGuestLogin">
            <v-text-field
              v-model="studentName"
              label="Your Name"
              placeholder="Enter your name..."
              variant="outlined"
              color="purple-darken-3"
              density="comfortable"
              prepend-inner-icon="mdi-account-outline"
              class="mb-3"
              hide-details
            />

            <button
              type="submit"
              class="kids-btn-pill kids-btn-green kids-btn-lg w-100 py-3 font-weight-black"
              :disabled="isGuestLoading"
            >
              Start Learning! 🚀
            </button>
          </v-form>
        </div>

        <!-- Teacher / Admin Mode -->
        <div v-else>
          <div class="text-center mb-5">
            <v-avatar color="grey-lighten-4" size="56" class="mb-3 border">
              <img src="/logo-augusttrung.png" alt="August Trung Logo" height="36" class="d-inline-block" />
            </v-avatar>
            <h1 class="text-h6 font-weight-bold text-grey-darken-4">
              Educator &amp; Admin Sign In
            </h1>
            <p class="text-caption text-grey-darken-1 mb-0">
              FLUENT Academic English Pronunciation Studio
            </p>
          </div>

          <v-form @submit.prevent="submitEmailPasswordLogin">
            <v-text-field
              v-model="emailInput"
              label="Email Address"
              placeholder="e.g. name@fluent.edu.vn"
              type="email"
              variant="outlined"
              color="primary"
              density="comfortable"
              prepend-inner-icon="mdi-email-outline"
              class="mb-3"
              hide-details="auto"
            />

            <v-text-field
              v-model="passwordInput"
              label="Password"
              placeholder="Enter password..."
              type="password"
              variant="outlined"
              color="primary"
              density="comfortable"
              prepend-inner-icon="mdi-lock-outline"
              class="mb-4"
              hide-details="auto"
            />

            <v-btn
              type="submit"
              color="primary"
              variant="flat"
              block
              height="44"
              class="font-weight-bold text-none"
              prepend-icon="mdi-login"
              :loading="isEmailLoading"
            >
              Sign In
            </v-btn>
          </v-form>

          <div class="d-flex align-center my-4 ga-2">
            <v-divider />
            <span class="text-caption text-grey font-weight-bold text-no-wrap" style="font-size: 11px;">
              OR
            </span>
            <v-divider />
          </div>

          <v-btn
            color="grey-darken-3"
            variant="outlined"
            block
            height="44"
            prepend-icon="mdi-google"
            class="font-weight-bold text-none"
            :loading="isGoogleLoading"
            @click="handleGoogleSignIn"
          >
            Sign in with Google
          </v-btn>
        </div>
      </v-card>

      <!-- Footer Attribution -->
      <div class="mt-6 border-t pt-4 text-caption text-grey-darken-1">
        Developed by <strong>August Trung</strong>
      </div>
    </div>
  </v-container>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  backendUrl: String
})

const emit = defineEmits(['login'])

const resolvedBackendUrl = computed(() => {
  const url = props.backendUrl || import.meta.env.VITE_BACKEND_URL || 'https://agrse-fluent-english-backend.hf.space'
  return url.replace(/\/+$/, '')
})

const loginMode = ref('student')
const emailInput = ref('')
const passwordInput = ref('')
const loginError = ref('')
const isEmailLoading = ref(false)

const studentName = ref('')
const isGuestLoading = ref(false)
const isGoogleLoading = ref(false)

const submitEmailPasswordLogin = async () => {
  if (!emailInput.value.trim() || !passwordInput.value.trim()) {
    loginError.value = 'Please enter both email and password.'
    return
  }
  isEmailLoading.value = true
  loginError.value = ''
  try {
    const base = resolvedBackendUrl.value
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: emailInput.value.trim(),
        password: passwordInput.value.trim()
      })
    })
    const contentType = res.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await res.json()
      if (res.ok) {
        emit('login', {
          id: data.user.id,
          user_id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
          tenant_id: data.user.tenant_id,
          token: data.token
        })
      } else {
        loginError.value = data.detail || 'Invalid email or password.'
      }
    } else {
      const textResp = await res.text()
      console.error('Non-JSON server response on login:', textResp)
      loginError.value = `Server error (${res.status}). Please try again later.`
    }
  } catch (e) {
    loginError.value = 'Login error: ' + e.message
  } finally {
    isEmailLoading.value = false
  }
}

const submitGuestLogin = () => {
  if (!studentName.value.trim()) {
    studentName.value = `Student ${Math.floor(100 + Math.random() * 900)}`
  }
  isGuestLoading.value = true
  setTimeout(() => {
    emit('login', {
      user_id: 1,
      name: studentName.value.trim(),
      role: 'student'
    })
    isGuestLoading.value = false
  }, 300)
}

const handleGoogleSignIn = () => {
  const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const REDIRECT_URI = window.location.origin
  const SCOPE = 'openid email profile'
  const RESPONSE_TYPE = 'token'

  if (!CLIENT_ID) {
    loginError.value = 'Google Client ID not configured.'
    return
  }

  isGoogleLoading.value = true
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=${RESPONSE_TYPE}&scope=${encodeURIComponent(SCOPE)}&prompt=select_account`
  window.location.href = authUrl
}
</script>
