import { Button, Text, View } from '@tarojs/components';
import Taro, { useRouter, useShareAppMessage, useShareTimeline } from '@tarojs/taro';
import { useMemo, useState } from 'react';
import { MealPlateShell } from '../../components/MealPlateShell';
import { getEngine } from '../../services/engine';
import { setPendingRankingTarget } from '../../store/navIntent';
import { AUDIENCE_LABELS_ZH, buildQueryString, getCertaintyBadgeClass } from '../../utils/format';
import './index.scss';

export default function EvidenceDetailPage() {
  const router = useRouter();
  const engine = useMemo(() => getEngine(), []);
  const slug = decodeURIComponent(router.params?.slug ?? 'magnesium-zinc-recovery');
  const [refsExpanded, setRefsExpanded] = useState(true);
  const topic = useMemo(() => engine.getEvidenceTopic(slug), [engine, slug]);
  const isWeapp = process.env.TARO_ENV === 'weapp';

  useShareAppMessage(() => ({
    title: topic ? `${topic.title} · 透食镜循证营养` : '透食镜 · 循证营养专题',
    path: `/pages/evidence-detail/index?slug=${encodeURIComponent(topic?.slug ?? slug)}`,
  }));
  useShareTimeline(() => ({
    title: topic ? `${topic.title} · 透食镜循证营养` : '透食镜 · 循证营养专题',
    query: `slug=${encodeURIComponent(topic?.slug ?? slug)}`,
  }));

  if (!topic) {
    return (
      <View className='ns-page ns-page--detail'>
        <View className='ns-card ns-notfound-box'>
          <Text>未找到对应循证专题</Text>
          <Text className='ns-evd-link' onClick={() => Taro.switchTab({ url: '/pages/evidence/index' })}>← 返回专题库</Text>
        </View>
      </View>
    );
  }

  const openFood = (nameZh: string) => {
    const r = engine.resolveFood(nameZh);
    if (r) Taro.navigateTo({ url: `/pages/food-detail/index${buildQueryString({ id: r.idx.food.id })}` });
    else Taro.switchTab({ url: '/pages/index/index' });
  };
  const copyDoi = (url: string) => Taro.setClipboardData({
    data: url, success: () => Taro.showToast({ title: '已复制文献链接', icon: 'none' }),
  });

  return (
    <View className='ns-page ns-page--detail'>
      <View className='ns-container ns-evd-article'>
        <View className='ns-evd-topbar'>
          <Text className='ns-evd-back' onClick={() => (Taro.getCurrentPages().length > 1 ? Taro.navigateBack() : Taro.switchTab({ url: '/pages/evidence/index' }))}>← 专题库</Text>
          <View className='ns-topbar-right'>
            {isWeapp && <Button className='ns-share-pill' openType='share'>转发</Button>}
            <Text className='ns-evd-readmeta font-mono num-tabular'>{`${topic.read_minutes} 分钟阅读 · ${topic.citation_count} 篇文献`}</Text>
          </View>
        </View>

        <View className='ns-evd-header'>
          {topic.evidence_certainty_label_zh && (
            <View className='ns-evd-certainty-wrap'>
              <Text className={`ns-badge ns-evd-certainty ${getCertaintyBadgeClass(topic.evidence_certainty)}`}>{`证据确定性：${topic.evidence_certainty_label_zh}`}</Text>
            </View>
          )}
          <Text className='ns-evd-title'>{topic.title}</Text>
          <Text className='ns-evd-subtitle'>{topic.subtitle}</Text>
          <View className='ns-evd-tags'>
            {topic.target_audiences.map((aud) => <Text key={aud} className='ns-badge ns-badge--accent'>{AUDIENCE_LABELS_ZH[aud]}</Text>)}
            {topic.related_nutrients.map((k) => (
              <Text key={k} className='ns-badge ns-badge--evidence' onClick={() => {
                if (k === 'kj') return;
                setPendingRankingTarget({ nutrientKey: k });
                Taro.switchTab({ url: '/pages/ranking/index' });
              }}>{`${engine.driData[k]?.name_zh ?? k} →`}</Text>
            ))}
          </View>
        </View>

        {topic.population_scope_zh && (
          <View className='ns-evd-scope'>
            <Text className='ns-evd-scope__label'>研究与适用人群边界</Text>
            <Text className='ns-evd-scope__text'>{topic.population_scope_zh}</Text>
          </View>
        )}

        <View className='ns-evd-tldr'>
          <Text className='ns-evd-tldr__label'>TL;DR 核心结论</Text>
          <View className='ns-evd-tldr__list'>
            {topic.tldr.map((line, i) => <Text key={i} className='ns-evd-tldr__item'>{`• ${line}`}</Text>)}
          </View>
        </View>

        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>01 / 生理与生化机制</Text>
          {topic.mechanisms.map((m, i) => (
            <View key={i} className='ns-evd-mech'>
              <Text className='ns-evd-mech__head'>{m.heading}</Text>
              <Text className='ns-evd-body'>{m.body}</Text>
            </View>
          ))}
        </View>

        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>02 / 餐桌实操建议</Text>
          <View className='ns-evd-tips'>
            {topic.practical_tips.map((tip, i) => (
              <View key={i} className='ns-card ns-evd-tip'>
                <Text className='ns-evd-tip__action'>{`${String(i + 1).padStart(2, '0')}. ${tip.action}`}</Text>
                <Text className='ns-evd-tip__detail'>{tip.detail}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>03 / 常见误解与事实对照</Text>
          <View className='ns-evd-myths'>
            {topic.myths_busted.map((mb, i) => (
              <View key={i} className='ns-card ns-myth-card'>
                <View className='ns-myth-card__top'><Text className='ns-myth-card__myth'>{`✕ 常见说法：${mb.myth}`}</Text></View>
                <View className='ns-myth-card__bottom'><Text className='ns-myth-card__reality'>{`✓ 循证事实：${mb.reality}`}</Text></View>
              </View>
            ))}
          </View>
        </View>

        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>04 / 原型食物实操推荐</Text>
          <View className='ns-evd-foods'>
            {topic.food_examples.map((fe) => {
              const r = engine.resolveFood(fe.name_zh);
              return (
                <View key={fe.name_zh} className='ns-card ns-evd-food-card' onClick={() => openFood(fe.name_zh)}>
                  <View className='ns-evd-food-card__head'>
                    <Text className='ns-evd-food-card__name'>{r ? `${fe.name_zh}（${r.idx.food.name_zh}）` : fe.name_zh}</Text>
                    <Text className='ns-evd-link'>查全营养 →</Text>
                  </View>
                  <Text className='ns-evd-food-card__why'>{fe.why}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {topic.limitations_zh && topic.limitations_zh.length > 0 && (
          <View className='ns-evd-sec'>
            <Text className='ns-evd-sec__title'>05 / 研究局限与适用边界</Text>
            <View className='ns-evd-limits'>
              {topic.limitations_zh.map((lim, i) => <Text key={i} className='ns-evd-limits__item'>{`• ${lim}`}</Text>)}
            </View>
          </View>
        )}

        {topic.self_adjustment_zh && (
          <View className='ns-evd-sec'>
            <Text className='ns-evd-sec__title'>06 / 作为可靠起点：结合自身反馈微调</Text>
            <View className='ns-evd-adjust'><Text className='ns-evd-adjust__text'>{topic.self_adjustment_zh}</Text></View>
          </View>
        )}

        <View className='ns-evd-sec'>
          <View className='ns-evd-sec__head-row'>
            <Text className='ns-evd-sec__title'>{`07 / 核验参考文献 (${topic.references.length})`}</Text>
            <Text className='ns-evd-link' onClick={() => setRefsExpanded((v) => !v)}>{refsExpanded ? '收起' : '展开全部'}</Text>
          </View>
          {refsExpanded && (
            <View className='ns-evd-refs'>
              {topic.references.map((ref, idx) => (
                <View key={ref.id} className='ns-card ns-ref-card'>
                  <View className='ns-ref-card__top'>
                    <Text className='ns-badge ns-badge--evidence ns-badge--mono'>{ref.evidence_level}</Text>
                    <Text className='ns-ref-card__authors num-tabular'>{`[${idx + 1}] ${ref.authors} (${ref.year})`}</Text>
                  </View>
                  <Text className='ns-ref-card__title'>{ref.title}</Text>
                  <Text className='ns-ref-card__journal'>{ref.journal}</Text>
                  {(ref.population_and_sample || ref.key_finding_quantified || ref.why_selected) && (
                    <View className='ns-ref-meta'>
                      {([['人群与样本', ref.population_and_sample], ['核心量化数据', ref.key_finding_quantified], ['入选理由', ref.why_selected]] as const)
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <View key={k} className='ns-ref-meta__row'>
                            <Text className='ns-ref-meta__k'>{k}</Text>
                            <Text className='ns-ref-meta__v num-tabular'>{v}</Text>
                          </View>
                        ))}
                    </View>
                  )}
                  <View className='ns-ref-card__foot'>
                    <Text className='ns-ref-card__doi font-mono'>{ref.doi_or_url}</Text>
                    <Text className='ns-ref-card__copy' onClick={() => copyDoi(ref.doi_or_url)}>复制链接</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
        <View className='ns-evd-disclaimer'><Text className='ns-evd-disclaimer__text'>{`医学免责声明：${topic.disclaimer_zh}`}</Text></View>
      </View>
      <MealPlateShell isTabPage={false} />
    </View>
  );
}
