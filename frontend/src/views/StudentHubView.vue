<template>
  <div class="student-hub mx-auto py-2 py-sm-4" style="max-width: 960px;">
    <!-- Greeting Banner -->
    <v-card class="kids-card kids-card-hero kids-gradient-sky pa-4 pa-sm-6 mb-6 text-white">
      <div class="d-flex align-center justify-space-between flex-wrap ga-4">
        <div class="d-flex align-center ga-3 ga-sm-4">
          <div class="hub-mascot-frame kids-floating d-flex align-center justify-center flex-shrink-0">
            <img
              src="/assets/kids/mascot-buddy-duo.svg"
              alt="Fluent Buddy Mascot"
              class="hub-mascot-img"
            />
          </div>
          <div>
            <h1 class="text-h5 text-sm-h4 font-weight-black tracking-tight mb-1">
              Hi, {{ firstName }}!
            </h1>
            <p class="text-body-2 text-sm-subtitle-1 font-weight-bold mb-0" style="opacity: 0.95;">
              Pick an adventure to play &amp; learn!
            </p>
          </div>
        </div>

        <div
          v-if="streak > 0"
          class="kids-pill-badge kids-pill-gold px-4 py-2 text-body-2 font-weight-black shadow-sm"
        >
          <img
            src="/assets/kids/badge-fire-duo.svg"
            alt="Streak Flame"
            style="width: 22px; height: 22px; object-fit: contain;"
          />
          <span>{{ streak }}-Day Streak!</span>
        </div>
      </div>
    </v-card>

    <!-- Primary 2x2 Starfall Activity Grid -->
    <v-row class="ma-n2 mb-5">
      <v-col
        v-for="card in visiblePrimaryCards"
        :key="card.id"
        cols="12"
        sm="6"
        class="pa-2"
      >
        <v-card
          :to="card.to"
          :class="['kids-hub-card', card.gradientClass, 'pa-5 pa-sm-6 d-flex align-center justify-space-between text-white position-relative h-100']"
        >
          <div class="d-flex align-center ga-4 pr-2">
            <div class="hub-card-icon-wrap d-flex align-center justify-center flex-shrink-0">
              <img :src="card.icon" :alt="card.title" class="hub-card-icon" />
            </div>
            <div>
              <div class="text-h5 font-weight-black tracking-tight mb-1">
                {{ card.title }}
              </div>
              <div class="text-body-2 font-weight-bold" style="opacity: 0.94;">
                {{ card.subtitle }}
              </div>
            </div>
          </div>

          <div class="d-flex flex-column align-end ga-2 flex-shrink-0">
            <v-chip
              v-if="card.badgeCount > 0"
              color="error"
              variant="flat"
              size="small"
              class="font-weight-black px-3"
            >
              {{ card.badgeCount }} Due
            </v-chip>
            <div class="hub-go-arrow d-flex align-center justify-center">
              <v-icon size="22" color="white">mdi-arrow-right-bold</v-icon>
            </div>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <!-- More Activities & My Progress Strip -->
    <div class="mb-2 px-1 d-flex align-center justify-space-between">
      <h2 class="text-subtitle-1 text-sm-h6 font-weight-black text-slate-800 tracking-tight">
        More Activities &amp; My Progress
      </h2>
    </div>

    <v-row class="ma-n2">
      <v-col
        v-for="tile in visibleMiniTiles"
        :key="tile.id"
        cols="6"
        sm="4"
        md="2"
        class="pa-2"
      >
        <v-card
          :to="tile.to"
          :role="tile.to ? undefined : 'button'"
          :tabindex="tile.to ? undefined : 0"
          class="kids-mini-tile pa-3 pa-sm-4 d-flex flex-column align-center justify-center text-center h-100"
          @click="handleTileClick(tile)"
          @keydown.enter="!tile.to && handleTileClick(tile)"
        >
          <div
            class="hub-mini-icon-wrap d-flex align-center justify-center mb-2"
            :style="{ backgroundColor: tile.bgColor }"
          >
            <img
              v-if="tile.iconSrc"
              :src="tile.iconSrc"
              :alt="tile.title"
              class="hub-mini-icon"
            />
            <v-icon v-else :color="tile.iconColor" size="26">
              {{ tile.mdiIcon }}
            </v-icon>
          </div>
          <div class="text-caption text-sm-body-2 font-weight-black text-grey-darken-4 leading-tight">
            {{ tile.title }}
          </div>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { isMyHanhSite } from '@/utils/siteProfile'

const props = defineProps({
  userName: {
    type: String,
    default: ''
  },
  streak: {
    type: Number,
    default: 0
  },
  urgentHomeworkCount: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['open-achievements', 'open-weak-words'])

const isMyHanhDomain = computed(() => isMyHanhSite())

const firstName = computed(() => {
  const trimmed = props.userName?.trim()
  return trimmed?.split(/\s+/)?.[0] || 'Explorer'
})

const visiblePrimaryCards = computed(() => {
  const cards = [
    {
      id: 'speaking',
      to: '/speaking',
      gradientClass: 'kids-gradient-sky',
      icon: '/assets/kids/icon-speaking-duo.svg',
      title: 'Speaking',
      subtitle: 'Say words & sentences',
      badgeCount: 0,
      visible: true
    },
    {
      id: 'shadowing',
      to: '/shadowing',
      gradientClass: 'kids-gradient-purple',
      icon: '/assets/kids/icon-shadowing-duo.svg',
      title: 'Shadowing',
      subtitle: 'Listen & repeat',
      badgeCount: 0,
      visible: true
    },
    {
      id: 'homework',
      to: '/homework',
      gradientClass: 'kids-gradient-gold',
      icon: '/assets/kids/icon-homework-duo.svg',
      title: 'Homework',
      subtitle: 'My class tasks',
      badgeCount: props.urgentHomeworkCount ?? 0,
      visible: true
    },
    {
      id: 'flashcards',
      to: '/flashcards',
      gradientClass: 'kids-gradient-mint',
      icon: '/assets/kids/icon-flashcards-duo.svg',
      title: 'Flashcards',
      subtitle: 'Learn new words',
      badgeCount: 0,
      visible: !isMyHanhDomain.value
    }
  ]
  return cards.filter((card) => card.visible)
})

const visibleMiniTiles = computed(() => {
  const tiles = [
    {
      id: 'picture-practice',
      title: 'Describe Picture',
      to: '/picture-practice',
      iconSrc: '/assets/kids/icon-picture-duo.svg',
      bgColor: '#EFF6FF',
      visible: !isMyHanhDomain.value
    },
    {
      id: 'weak-words',
      title: 'Weak Words',
      action: 'open-weak-words',
      mdiIcon: 'mdi-spellcheck',
      iconColor: 'teal-darken-2',
      bgColor: '#F0FDFA',
      visible: true
    },
    {
      id: 'history',
      title: 'History Log',
      to: '/history',
      iconSrc: '/assets/kids/icon-history-duo.svg',
      bgColor: '#F5F3FF',
      visible: true
    },
    {
      id: 'stats',
      title: 'My Stats',
      to: '/stats',
      iconSrc: '/assets/kids/icon-analytics-duo.svg',
      bgColor: '#ECFEFF',
      visible: !isMyHanhDomain.value
    },
    {
      id: 'leaderboard',
      title: 'Leaderboard',
      to: '/leaderboard',
      iconSrc: '/assets/kids/icon-leaderboard-duo.svg',
      bgColor: '#FEFCE8',
      visible: true
    },
    {
      id: 'badges',
      title: 'Badges',
      action: 'open-achievements',
      iconSrc: '/assets/kids/badge-star-duo.svg',
      bgColor: '#FFFBEB',
      visible: true
    }
  ]
  return tiles.filter((tile) => tile.visible)
})

const handleTileClick = (tile) => {
  if (tile?.action) {
    emit(tile.action)
  }
}
</script>

<style scoped>
.hub-mascot-frame {
  width: 68px;
  height: 68px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(8px);
}

.hub-mascot-img {
  width: 54px;
  height: 54px;
  object-fit: contain;
}

.hub-card-icon-wrap {
  width: 72px;
  height: 72px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(8px);
}

.hub-card-icon {
  width: 54px;
  height: 54px;
  object-fit: contain;
}

.hub-go-arrow {
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.24);
}

.hub-mini-icon-wrap {
  width: 48px;
  height: 48px;
  border-radius: 16px;
}

.hub-mini-icon {
  width: 34px;
  height: 34px;
  object-fit: contain;
}
</style>
