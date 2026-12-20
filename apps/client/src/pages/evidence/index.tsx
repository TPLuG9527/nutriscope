import { Input, ScrollView, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import {
  TARGET_AUDIENCES,
  type EvidenceCertainty,
  type TargetAudience,
} from '@wholefood/core';
import { useMemo, useState } from 'react';
import { MealPlateShell } from '../../components/MealPlateShell';
import { getEngine } from '../../services/engine';
import { AUDIENCE_LABELS_ZH } from '../../utils/format';
import './index.scss';

function getCertaintyBadgeClass(certainty?: EvidenceCertainty): string {
  if (certainty === 'high') return 'ns-badge--accent';
  if (certainty === 'evolving') return 'ns-badge--caution';
  return 'ns-badge--evidence';
}

export default function EvidencePage() {
  const engine = useMemo(() => getEngine(), []);
  const charter = useMemo(() => engine.getEvidenceCharter(), [engine]);
  const [audience, setAudience] = useState<TargetAudience | 'all'>('all');
  const [keyword, setKeyword] = useState('');
  const [showCharter, setShowCharter] = useState(false);

  const topics = useMemo(() => {
    return engine.listEvidenceTopics({
      audience: audience === 'all' ? undefined : audience,
      keyword: keyword.trim() || undefined,
    });
  }, [engine, audience, keyword]);

  return (
    <View className='ns-page'>
      <View className='ns-container'>
        <View className='ns-ev-head'>
          <Text className='ns-masthead-coord'>
            NUTRISCOPE // 03 · PEER-REVIEWED MONOGRAPHS
          </Text>
          <Text className='ns-ev-title'>循证营养专题库</Text>
          <Text className='ns-ev-sub'>
            结论先行 · 量化边界透明 · 100% 核验同行评审文献与权威指南
          </Text>
        </View>

        {/* Expandable Literature Selection Charter Card (v1.1) */}
        {charter && (
          <View className='ns-ev-charter'>
            <View
              className='ns-ev-charter__head'
              onClick={() => setShowCharter((v) => !v)}
            >
              <View className='ns-ev-charter__left'>
                <View className='ns-ev-charter__badges'>
                  <Text className='ns-badge ns-badge--accent ns-badge--mono ns-ev-charter__b'>
                    {`循证标准 v${charter.schema_version}`}
                  </Text>
                  <Text className='ns-badge ns-badge--neutral ns-badge--mono ns-ev-charter__b'>
                    {`${charter.principles.length} 原则 · ${charter.evidence_pyramid.length} 层金字塔`}
                  </Text>
                </View>
                <Text className='ns-ev-charter__summary'>
                  5层人类证据金字塔 · 拒绝噱头 · 概率区间起点 · 排除动物/细胞实验直接外推
                </Text>
              </View>
              <Text className='ns-ev-charter__toggle'>
                {showCharter ? '收起标准 ▴' : '筛选标准 ⓘ'}
              </Text>
            </View>

            {showCharter && (
              <View className='ns-ev-charter__body'>
                <Text className='ns-ev-charter__intro'>{charter.summary_zh}</Text>

                <Text className='ns-ev-charter__sec-title'>六条文献筛选原则</Text>
                <View className='ns-ev-charter__principles'>
                  {charter.principles.map((p, idx) => (
                    <View key={p.id} className='ns-ev-principle'>
                      <Text className='ns-ev-principle__title'>
                        {`${String(idx + 1).padStart(2, '0')}. ${p.title_zh}`}
                      </Text>
                      <Text className='ns-ev-principle__detail'>{p.detail_zh}</Text>
                    </View>
                  ))}
                </View>

                <Text className='ns-ev-charter__sec-title'>五层证据金字塔</Text>
                <View className='ns-ev-pyramid'>
                  {charter.evidence_pyramid.map((t) => (
                    <View key={t.tier} className='ns-ev-tier'>
                      <View className='ns-ev-tier__head'>
                        <Text
                          className={`ns-ev-tier__num font-mono ${t.tier <= 2 ? 'ns-ev-tier__num--top' : t.tier === 5 ? 'ns-ev-tier__num--low' : ''}`}
                        >
                          {`T${t.tier}`}
                        </Text>
                        <Text className='ns-ev-tier__label'>{t.label_zh}</Text>
                        <Text className='ns-ev-tier__lvl font-mono'>{t.level}</Text>
                      </View>
                      <Text className='ns-ev-tier__note'>{t.note_zh}</Text>
                    </View>
                  ))}
                </View>

                <View className='ns-ev-charter__excluded'>
                  <Text className='ns-ev-charter__excluded-txt'>
                    {`排除说明：${charter.excluded_as_human_proof_zh}`}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        <View className='ns-console-panel'>
          <View className='ns-ev-search'>
            <Text className='ns-search-icon'>⌕</Text>
            <Input
              className='ns-ev-search__input'
              placeholder='检索专题：蛋白质 / 镁 / 胆固醇 / 控糖 / 维D'
              placeholderClass='ns-ev-search__placeholder'
              value={keyword}
              onInput={(e) => setKeyword(e.detail.value)}
            />
            {keyword && (
              <Text className='ns-ev-search__clear' onClick={() => setKeyword('')}>
                ×
              </Text>
            )}
          </View>

          <ScrollView scrollX className='ns-hscroll ns-ev-aud'>
            <View className='ns-hscroll__inner'>
              <Text
                className={`ns-ev-aud-chip ${audience === 'all' ? 'ns-ev-aud-chip--active' : ''}`}
                onClick={() => setAudience('all')}
              >
                全部人群
              </Text>
              {TARGET_AUDIENCES.map((aud) => (
                <Text
                  key={aud}
                  className={`ns-ev-aud-chip ${audience === aud ? 'ns-ev-aud-chip--active' : ''}`}
                  onClick={() => setAudience(aud)}
                >
                  {AUDIENCE_LABELS_ZH[aud]}
                </Text>
              ))}
            </View>
          </ScrollView>
        </View>

        <View className='ns-ev-list'>
          {topics.map((topic, idx) => (
            <View
              key={topic.slug}
              className='ns-card ns-ev-card'
              onClick={() =>
                Taro.navigateTo({
                  url: `/pages/evidence-detail/index?slug=${encodeURIComponent(topic.slug)}`,
                })
              }
            >
              <View className='ns-ev-card__meta-row'>
                <Text className='ns-ev-card__idx font-mono num-tabular'>
                  {`TOPIC ${String(idx + 1).padStart(2, '0')} · ${topic.read_minutes} MIN · ${topic.citation_count} 篇文献`}
                </Text>
              </View>

              {topic.evidence_certainty_label_zh && (
                <View className='ns-ev-card__certainty-row'>
                  <Text
                    className={`ns-badge ns-ev-card__certainty ${getCertaintyBadgeClass(topic.evidence_certainty)}`}
                  >
                    {topic.evidence_certainty_label_zh}
                  </Text>
                </View>
              )}

              <Text className='ns-ev-card__title'>{topic.title}</Text>
              <Text className='ns-ev-card__sub'>{topic.subtitle}</Text>

              {topic.population_scope_zh && (
                <Text className='ns-ev-card__scope'>
                  {`适用边界：${topic.population_scope_zh}`}
                </Text>
              )}

              {topic.tldr[0] && (
                <View className='ns-ev-card__tldr'>
                  <Text className='ns-ev-card__tldr-text'>{`• ${topic.tldr[0]}`}</Text>
                </View>
              )}

              <View className='ns-ev-card__foot'>
                <View className='ns-ev-card__tags'>
                  {topic.target_audiences.slice(0, 2).map((a) => (
                    <Text key={a} className='ns-badge ns-badge--accent'>
                      {AUDIENCE_LABELS_ZH[a]}
                    </Text>
                  ))}
                  {topic.related_nutrients.slice(0, 2).map((nKey) => (
                    <Text key={nKey} className='ns-badge ns-badge--evidence'>
                      {engine.driData[nKey]?.name_zh ?? nKey}
                    </Text>
                  ))}
                </View>
                <Text className='ns-ev-card__read'>阅读全文 →</Text>
              </View>
            </View>
          ))}
        </View>

        <View className='ns-ev-disclaimer'>
          <Text className='ns-ev-disclaimer__text'>
            {engine.getEvidenceDisclaimer()}
          </Text>
        </View>
      </View>

      <MealPlateShell isTabPage />
    </View>
  );
}
