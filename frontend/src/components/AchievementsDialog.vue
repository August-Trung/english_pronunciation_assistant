<template>
  <v-dialog v-model="dialog" max-width="760" scrollable>
    <v-card rounded="xl" class="overflow-hidden">
      <!-- Kids Trophy Header -->
      <div class="kids-gradient-purple text-white pa-4 d-flex align-center justify-space-between">
        <div class="d-flex align-center ga-3">
          <v-avatar color="amber" size="46" class="elevation-2">
            <v-icon color="white" size="28">mdi-trophy-award</v-icon>
          </v-avatar>
          <div>
            <div class="text-subtitle-1 text-sm-h6 font-weight-black tracking-tight">
              TROPHY ROOM & BADGES
            </div>
            <div class="text-caption" style="opacity: 0.92;">
              {{ unlockedCount }} of {{ achievements.length }} badges unlocked — keep practicing to collect them all!
            </div>
          </div>
        </div>
        <v-btn icon="mdi-close" variant="text" color="white" @click="dialog = false" />
      </div>

      <v-card-text class="pa-4 bg-grey-lighten-5">
        <!-- Overall Collection Progress + Filter Tabs -->
        <div class="bg-white pa-3 rounded-xl border mb-4">
          <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-2">
            <div class="d-flex align-center ga-2">
              <v-chip
                size="small"
                :color="filterMode === 'all' ? 'purple-darken-2' : 'grey-darken-1'"
                :variant="filterMode === 'all' ? 'flat' : 'tonal'"
                class="font-weight-black cursor-pointer"
                @click="filterMode = 'all'"
              >
                All ({{ achievements.length }})
              </v-chip>
              <v-chip
                size="small"
                :color="filterMode === 'unlocked' ? 'success' : 'grey-darken-1'"
                :variant="filterMode === 'unlocked' ? 'flat' : 'tonal'"
                class="font-weight-black cursor-pointer"
                @click="filterMode = 'unlocked'"
              >
                Unlocked ({{ unlockedCount }})
              </v-chip>
              <v-chip
                size="small"
                :color="filterMode === 'locked' ? 'amber-darken-3' : 'grey-darken-1'"
                :variant="filterMode === 'locked' ? 'flat' : 'tonal'"
                class="font-weight-black cursor-pointer"
                @click="filterMode = 'locked'"
              >
                Locked ({{ lockedCount }})
              </v-chip>
            </div>
            <span class="text-caption font-weight-black text-purple-darken-2">
              {{ progressPercent }}% Complete
            </span>
          </div>
          <v-progress-linear
            :model-value="progressPercent"
            color="amber-darken-2"
            bg-color="grey-lighten-3"
            height="10"
            rounded
          />
        </div>

        <div v-if="isLoading" class="text-center py-8">
          <v-progress-circular indeterminate color="primary" size="36" />
        </div>

        <div v-else-if="errorMessage" class="text-error text-caption">{{ errorMessage }}</div>
        <div v-else-if="!filteredAchievements.length" class="text-center text-grey-darken-1 text-body-2 py-6">
          No badges in this filter yet.
        </div>

        <v-row v-else class="ma-0">
          <v-col
            v-for="item in filteredAchievements"
            :key="item.badge_id"
            cols="12"
            sm="6"
            class="pa-2"
          >
            <v-card
              border
              flat
              rounded="xl"
              class="pa-3 fill-height d-flex flex-column justify-space-between"
              :class="item.unlocked ? 'bg-white border-primary' : 'bg-grey-lighten-4'"
              :style="item.unlocked ? '' : 'opacity: 0.82;'"
            >
              <div class="d-flex align-start ga-3 mb-2">
                <v-avatar
                  :color="item.unlocked ? (item.color || 'primary') : 'grey-lighten-2'"
                  size="46"
                  class="flex-shrink-0 elevation-1"
                >
                  <v-icon :color="item.unlocked ? 'white' : 'grey-darken-1'" size="24">
                    {{ item.unlocked ? (item.icon || 'mdi-trophy-award') : 'mdi-lock-outline' }}
                  </v-icon>
                </v-avatar>

                <div class="flex-grow-1 overflow-hidden">
                  <div class="d-flex align-center flex-wrap ga-1 mb-0.5">
                    <span class="text-subtitle-2 font-weight-black text-grey-darken-4">
                      {{ item.title }}
                    </span>
                    <v-chip
                      v-if="item.is_equipped"
                      size="x-small"
                      color="success"
                      variant="flat"
                      class="font-weight-black"
                    >
                      Equipped
                    </v-chip>
                    <v-chip
                      v-else-if="!item.unlocked"
                      size="x-small"
                      color="grey"
                      variant="tonal"
                      class="font-weight-bold"
                    >
                      Locked
                    </v-chip>
                  </div>
                  <div class="text-caption text-grey-darken-1" style="line-height: 1.3;">
                    {{ item.description }}
                  </div>
                </div>
              </div>

              <!-- Unlocked: Equip Button | Locked: Progress Bar -->
              <div class="pt-2 border-t d-flex align-center justify-space-between ga-2">
                <template v-if="item.unlocked">
                  <span class="text-caption font-weight-bold text-success d-flex align-center ga-1">
                    <v-icon size="x-small">mdi-check-circle</v-icon> Unlocked
                  </span>
                  <button
                    v-if="item.is_equipped"
                    type="button"
                    class="kids-btn-pill kids-btn-white kids-btn-sm font-weight-black"
                    @click="toggleEquip('')"
                  >
                    Unequip
                  </button>
                  <button
                    v-else
                    type="button"
                    class="kids-btn-pill kids-btn-blue kids-btn-sm font-weight-black"
                    @click="toggleEquip(item.badge_id)"
                  >
                    Equip Title
                  </button>
                </template>
                <template v-else>
                  <div class="flex-grow-1">
                    <div class="d-flex justify-space-between text-caption text-grey-darken-2 font-weight-bold mb-1" style="font-size: 11px;">
                      <span>Progress</span>
                      <span>{{ item.progress ?? 0 }} / {{ item.target ?? 1 }}</span>
                    </div>
                    <v-progress-linear
                      :model-value="item.target ? Math.min(100, Math.round(((item.progress ?? 0) / item.target) * 100)) : 0"
                      color="primary"
                      bg-color="grey-lighten-2"
                      height="6"
                      rounded
                    />
                  </div>
                </template>
              </div>
            </v-card>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  modelValue: Boolean,
  backendUrl: String,
  userId: Number
})

const emit = defineEmits(['update:modelValue', 'badge-updated'])

const dialog = ref(props.modelValue)
const achievements = ref([])
const isLoading = ref(false)
const errorMessage = ref('')
const filterMode = ref('all')

const unlockedCount = computed(() => achievements.value.filter((a) => a.unlocked).length)
const lockedCount = computed(() => achievements.value.filter((a) => !a.unlocked).length)
const progressPercent = computed(() =>
  achievements.value.length ? Math.round((unlockedCount.value / achievements.value.length) * 100) : 0
)

const filteredAchievements = computed(() => {
  if (filterMode.value === 'unlocked') return achievements.value.filter((a) => a.unlocked)
  if (filterMode.value === 'locked') return achievements.value.filter((a) => !a.unlocked)
  return achievements.value
})

watch(() => props.modelValue, (val) => {
  dialog.value = val
  if (val && props.userId) {
    fetchAchievements()
  }
})

watch(dialog, (val) => {
  emit('update:modelValue', val)
})

const fetchAchievements = async () => {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const res = await fetch(`${props.backendUrl}/api/users/${props.userId}/achievements`)
    if (!res.ok) throw new Error('Could not load badges.')
    const data = await res.json()
    achievements.value = Array.isArray(data.achievements) ? data.achievements : []
  } catch (err) {
    console.error('Error fetching achievements:', err)
    errorMessage.value = 'Could not load badges. Please try again.'
  } finally {
    isLoading.value = false
  }
}

const toggleEquip = async (code) => {
  try {
    const res = await fetch(`${props.backendUrl}/api/users/${props.userId}/equip-badge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ badge_id: code })
    })
    if (!res.ok) throw new Error('Could not update badge.')
    await fetchAchievements()
    emit('badge-updated')
  } catch (err) {
    console.error('Error equipping badge:', err)
    errorMessage.value = 'Could not update the badge. Please try again.'
  }
}
</script>
