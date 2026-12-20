import { Text, View } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import type { EvidenceCertainty } from '@wholefood/core';
import { useMemo, useState } from 'react';
import { MealPlateShell } from '../../components/MealPlateShell';
import { getEngine } from '../../services/engine';
import { setPendingRankingTarget } from '../../store/navIntent';
import { AUDIENCE_LABELS_ZH, buildQueryString } from '../../utils/format';
import './index.scss';

function getCertaintyBadgeClass(certainty?: EvidenceCertainty): string {
  if (certainty === 'high') return 'ns-badge--accent';
  if (certainty === 'evolving') return 'ns-badge--caution';
  return 'ns-badge--evidence';
}

export default function EvidenceDetailPage() {
  const router = useRouter();
  const engine = useMemo(() => getEngine(), []);
  const slug = decodeURIComponent(router.params?.slug ?? 'magnesium-zinc-recovery');
  const [refsExpanded, setRefsExpanded] = useState(true);

  const topic = useMemo(() => engine.getEvidenceTopic(slug), [engine, slug]);

  if (!topic) {
    return (
      <View className='ns-page ns-page--detail'>
        <View className='ns-card ns-evd-notfound'>
          <Text>未找到对应循证专题</Text>
          <Text
            className='ns-evd-link'
            onClick={() => Taro.switchTab({ url: '/pages/evidence/index' })}
          >
            ← 返回专题库
          </Text>
        </View>
      </View>
    );
  }

  const handleOpenFoodExample = (nameZh: string) => {
    const resolved = engine.resolveFood(nameZh);
    if (resolved) {
      Taro.navigateTo({
        url: `/pages/food-detail/index${buildQueryString({ id: resolved.idx.food.id })}`,
      });
    } else {
      Taro.switchTab({ url: '/pages/index/index' });
    }
  };

  const handleCopyDoi = (doiOrUrl: string) => {
    Taro.setClipboardData({
      data: doiOrUrl,
      success: () => {
        Taro.showToast({ title: '已复制文献链接', icon: 'none' });
      },
    });
  };

  return (
    <View className='ns-page ns-page--detail'>
      <View className='ns-container ns-evd-article'>
        {/* Editorial Top Bar */}
        <View className='ns-evd-topbar'>
          <Text
            className='ns-evd-back'
            onClick={() => {
              const pages = Taro.getCurrentPages();
              if (pages.length > 1) {
                Taro.navigateBack();
              } else {
                Taro.switchTab({ url: '/pages/evidence/index' });
              }
            }}
          >
            ← 专题库
          </Text>
          <Text className='ns-evd-readmeta font-mono num-tabular'>
            {`${topic.read_minutes} 分钟阅读 · ${topic.citation_count} 篇文献`}
          </Text>
        </View>

        {/* Article Title, Certainty Badge & Tags */}
        <View className='ns-evd-header'>
          {topic.evidence_certainty_label_zh && (
            <View className='ns-evd-certainty-wrap'>
              <Text
                className={`ns-badge ns-evd-certainty ${getCertaintyBadgeClass(topic.evidence_certainty)}`}
              >
                {`证据确定性：${topic.evidence_certainty_label_zh}`}
              </Text>
            </View>
          )}
          <Text className='ns-evd-title'>{topic.title}</Text>
          <Text className='ns-evd-subtitle'>{topic.subtitle}</Text>
          <View className='ns-evd-tags'>
            {topic.target_audiences.map((aud) => (
              <Text key={aud} className='ns-badge ns-badge--accent'>
                {AUDIENCE_LABELS_ZH[aud]}
              </Text>
            ))}
            {topic.related_nutrients.map((nKey) => (
              <Text
                key={nKey}
                className='ns-badge ns-badge--evidence'
                onClick={() => {
                  if (nKey === 'kj') return;
                  setPendingRankingTarget({ nutrientKey: nKey });
                  Taro.switchTab({ url: '/pages/ranking/index' });
                }}
              >
                {`${engine.driData[nKey]?.name_zh ?? nKey} →`}
              </Text>
            ))}
          </View>
        </View>

        {/* Population Applicability Scope Strip (v1.1) */}
        {topic.population_scope_zh && (
          <View className='ns-evd-scope'>
            <Text className='ns-evd-scope__label'>研究与适用人群边界</Text>
            <Text className='ns-evd-scope__text'>{topic.population_scope_zh}</Text>
          </View>
        )}

        {/* TL;DR Callout Box */}
        <View className='ns-evd-tldr'>
          <Text className='ns-evd-tldr__label'>TL;DR 核心结论</Text>
          <View className='ns-evd-tldr__list'>
            {topic.tldr.map((line, i) => (
              <Text key={i} className='ns-evd-tldr__item'>
                {`• ${line}`}
              </Text>
            ))}
          </View>
        </View>

        {/* 01 / Physiological Mechanisms */}
        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>01 / 生理与生化机制</Text>
          {topic.mechanisms.map((m, idx) => (
            <View key={idx} className='ns-evd-mech'>
              <Text className='ns-evd-mech__head'>{m.heading}</Text>
              <Text className='ns-evd-body'>{m.body}</Text>
            </View>
          ))}
        </View>

        {/* 02 / Practical Whole-Food Tips */}
        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>02 / 餐桌实操建议</Text>
          <View className='ns-evd-tips'>
            {topic.practical_tips.map((tip, idx) => (
              <View key={idx} className='ns-card ns-evd-tip'>
                <Text className='ns-evd-tip__action'>
                  {`${String(idx + 1).padStart(2, '0')}. ${tip.action}`}
                </Text>
                <Text className='ns-evd-tip__detail'>{tip.detail}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 03 / Common Misconceptions vs Evidence */}
        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>03 / 常见误解与事实对照</Text>
          <View className='ns-evd-myths'>
            {topic.myths_busted.map((mb, idx) => (
              <View key={idx} className='ns-card ns-myth-card'>
                <View className='ns-myth-card__top'>
                  <Text className='ns-myth-card__myth'>{`✕ 常见说法：${mb.myth}`}</Text>
                </View>
                <View className='ns-myth-card__bottom'>
                  <Text className='ns-myth-card__reality'>{`✓ 循证事实：${mb.reality}`}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* 04 / Whole-Food Examples (Clickable -> Food Detail!) */}
        <View className='ns-evd-sec'>
          <Text className='ns-evd-sec__title'>04 / 原型食物实操推荐</Text>
          <View className='ns-evd-foods'>
            {topic.food_examples.map((fe) => {
              const resolved = engine.resolveFood(fe.name_zh);
              return (
                <View
                  key={fe.name_zh}
                  className='ns-card ns-evd-food-card'
                  onClick={() => handleOpenFoodExample(fe.name_zh)}
                >
                  <View className='ns-evd-food-card__head'>
                    <Text className='ns-evd-food-card__name'>
                      {resolved ? `${fe.name_zh}（${resolved.idx.food.name_zh}）` : fe.name_zh}
                    </Text>
                    <Text className='ns-evd-link'>查全营养 →</Text>
                  </View>
                  <Text className='ns-evd-food-card__why'>{fe.why}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* 05 / Research Limitations & Applicability Boundaries (v1.1) */}
        {topic.limitations_zh && topic.limitations_zh.length > 0 && (
          <View className='ns-evd-sec'>
            <Text className='ns-evd-sec__title'>05 / 研究局限与适用边界</Text>
            <View className='ns-evd-limits'>
              {topic.limitations_zh.map((lim, i) => (
                <Text key={i} className='ns-evd-limits__item'>
                  {`• ${lim}`}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* 06 / Reliable Starting Point + Self-Adjustment (v1.1) */}
        {topic.self_adjustment_zh && (
          <View className='ns-evd-sec'>
            <Text className='ns-evd-sec__title'>06 / 作为可靠起点：结合自身反馈微调</Text>
            <View className='ns-evd-adjust'>
              <Text className='ns-evd-adjust__text'>{topic.self_adjustment_zh}</Text>
            </View>
          </View>
        )}

        {/* 07 / Expandable Peer-Reviewed References with v1.1 Structured Metadata */}
        <View className='ns-evd-sec'>
          <View className='ns-evd-sec__head-row'>
            <Text className='ns-evd-sec__title'>
              {`07 / 核验参考文献 (${topic.references.length})`}
            </Text>
            <Text
              className='ns-evd-link'
              onClick={() => setRefsExpanded((v) => !v)}
            >
              {refsExpanded ? '收起' : '展开全部'}
            </Text>
          </View>

          {refsExpanded && (
            <View className='ns-evd-refs'>
              {topic.references.map((ref, idx) => (
                <View key={ref.id} className='ns-card ns-ref-card'>
                  <View className='ns-ref-card__top'>
                    <Text className='ns-badge ns-badge--evidence ns-badge--mono'>
                      {ref.evidence_level}
                    </Text>
                    <Text className='ns-ref-card__authors num-tabular'>
                      {`[${idx + 1}] ${ref.authors} (${ref.year})`}
                    </Text>
                  </View>
                  <Text className='ns-ref-card__title'>{ref.title}</Text>
                  <Text className='ns-ref-card__journal'>{ref.journal}</Text>

                  {(ref.population_and_sample || ref.key_finding_quantified || ref.why_selected) && (
                    <View className='ns-ref-meta'>
                      {ref.population_and_sample && (
                        <View className='ns-ref-meta__row'>
                          <Text className='ns-ref-meta__k'>人群与样本</Text>
                          <Text className='ns-ref-meta__v num-tabular'>
                            {ref.population_and_sample}
                          </Text>
                        </View>
                      )}
                      {ref.key_finding_quantified && (
                        <View className='ns-ref-meta__row'>
                          <Text className='ns-ref-meta__k'>核心量化数据</Text>
                          <Text className='ns-ref-meta__v num-tabular'>
                            {ref.key_finding_quantified}
                          </Text>
                        </View>
                      )}
                      {ref.why_selected && (
                        <View className='ns-ref-meta__row'>
                          <Text className='ns-ref-meta__k'>入选理由</Text>
                          <Text className='ns-ref-meta__v'>{ref.why_selected}</Text>
                        </View>
                      )}
                    </View>
                  )}

                  <View className='ns-ref-card__foot'>
                    <Text className='ns-ref-card__doi font-mono'>{ref.doi_or_url}</Text>
                    <Text
                      className='ns-ref-card__copy'
                      onClick={() => handleCopyDoi(ref.doi_or_url)}
                    >
                      复制链接
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Medical Disclaimer Footer */}
        <View className='ns-evd-disclaimer'>
          <Text className='ns-evd-disclaimer__text'>
            {`医学免责声明：${topic.disclaimer_zh}`}
          </Text>
        </View>
      </View>

      <MealPlateShell isTabPage={false} />
    </View>
  );
}
