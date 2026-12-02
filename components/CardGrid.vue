<script setup>
import { Sparkles } from 'lucide-vue-next'
import { cardPrice, occasionById, priceLabel } from '~/data/catalog'

defineProps({ cards: { type: Array, required: true }, featured: Boolean })
</script>

<template>
  <div class="product-grid" :class="{ 'product-grid-featured': featured }">
    <article v-for="card in cards" :key="card.id" class="product-card">
      <NuxtLink class="product-visual" :to="'/cards/' + card.id" :aria-label="'View ' + card.name"
        :style="{ '--product-tone': occasionById[card.occasion].tint, '--product-accent': occasionById[card.occasion].ink }">
        <CardCover :card="card" />
      </NuxtLink>
      <div class="product-meta">
        <div class="product-labels">
          <span>{{ occasionById[card.occasion].label }}</span>
          <span v-if="card.tag === 'Bestseller' || card.tag === 'New'" class="product-tag">{{ card.tag }}</span>
        </div>
        <component :is="featured ? 'h3' : 'h2'" class="product-name">
          <NuxtLink :to="'/cards/' + card.id">{{ card.name }}</NuxtLink>
        </component>
        <div class="product-bottom">
          <strong>From {{ priceLabel(cardPrice(card, 'digital')) }}</strong>
          <NuxtLink class="text-button" :to="{ path: '/studio', query: { card: card.id } }" :aria-label="'Customize ' + card.name">
            <Sparkles :size="15" aria-hidden="true" /> Customize
          </NuxtLink>
        </div>
      </div>
    </article>
  </div>
</template>
