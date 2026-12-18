import { createWebHistory, createRouter } from 'vue-router';
import ButtonView from './pages/ButtonView.vue';
import LeaderBoardView from './pages/LeaderBoardView.vue';
import PairView from './pages/PairView.vue';
import ProfileView from './pages/ProfileView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: ButtonView },
    { path: '/leaderboard', name: 'leaderboard', component: LeaderBoardView },
    { path: '/pair', name: 'pair', component: PairView },
    { path: '/me', name: 'profile', component: ProfileView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

export default router;
