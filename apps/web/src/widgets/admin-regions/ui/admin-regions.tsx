'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@shared/api';
import { countryName, cx, formatNumber, regionName, type PlaceCount, type PlaceRange, type PlaceTally } from '@shared/lib';
import { getGuardRegions, type GuardRegions } from '@entities/guard';
import { getVisitRegions, type VisitRegions } from '@entities/visit';
import { share } from '../lib/scale';
import { KoreaMap, WorldMap } from './region-maps';
import './admin-regions.css';

type View = 'visits' | 'attacks';

const RANGES: { value: PlaceRange; label: string }[] = [
  { value: 'today', label: '오늘' },
  { value: '7d', label: '7일' },
  { value: '30d', label: '30일' },
];
const VIEWS: { value: View; label: string }[] = [
  { value: 'visits', label: '방문자' },
  { value: 'attacks', label: '털기 시도' },
];
const UNIT: Record<View, string> = { visits: '명', attacks: '번' };

const day = (value: string) => `${Number(value.slice(5, 7))}월 ${Number(value.slice(8, 10))}일`;
const period = (from: string, to: string) => (from === to ? day(to) : `${day(from)} ~ ${day(to)}`);

/** 라벨 테이프 묶음. 고른 것만 검은 테이프 */
function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="region-choice" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} className={cx(option.value === value && 'is-on')} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** 나라별, 시도별 표. 지도의 숫자를 그대로 읽을 수 있는 자리. 털기 시도는 주소 수도 같이 */
function PlaceTable({ caption, place, rows, total, unit, nameOf, addresses }: {
  caption: string;
  place: '시도' | '나라';
  rows: PlaceCount[];
  total: number;
  unit: string;
  nameOf: (code: string) => string;
  addresses?: Map<string, number>;
}) {
  if (!rows.length) return <p className="region-empty">{caption}: 아직 없어요.</p>;
  return (
    <table className="region-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{place}</th>
          <th scope="col">{unit === '명' ? '방문' : '기록'}</th>
          {addresses && <th scope="col">주소</th>}
          <th scope="col">비율</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.code}>
            <td>{nameOf(row.code)}</td>
            <td>{formatNumber(row.count)}</td>
            {addresses && <td>{formatNumber(addresses.get(row.code) ?? 0)}</td>}
            <td>{share(row.count, total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 관리실 '접속 지역'. 방문자와 털기 시도가 어느 나라, 어느 시도에서 왔는지. 권한(server:read)이 있을 때만 보임 */
export function AdminRegions() {
  const [range, setRange] = useState<PlaceRange>('today');
  const [view, setView] = useState<View>('visits');
  const [visits, setVisits] = useState<VisitRegions | null>(null);
  const [attacks, setAttacks] = useState<GuardRegions | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      Promise.all([getVisitRegions(range), getGuardRegions(range)]).then(
        ([visitData, attackData]) => {
          setVisits(visitData);
          setAttacks(attackData);
          setError(null);
        },
        (reason) => setError(errorMessage(reason)),
      ),
    [range],
  );

  useEffect(() => {
    load();
  }, [load]);

  const source = view === 'visits' ? visits : attacks;
  const tally: PlaceTally | null = view === 'visits' ? (visits?.visits ?? null) : (attacks?.events ?? null);
  const addressTally = view === 'attacks' ? attacks?.addresses : undefined;
  const unit = UNIT[view];
  const abroadCountries = tally?.countries.filter((row) => row.code !== 'KR' && row.code !== 'ZZ').length ?? 0;
  const tiles = tally && source && [
    { label: view === 'visits' ? '전체 방문' : '털기 기록', value: tally.total, note: period(source.from, source.to) },
    { label: '국내', value: tally.korea, note: '시도까지 확인함' },
    { label: '해외', value: tally.abroad, note: `${abroadCountries}개 나라` },
    { label: '모름', value: tally.unknown, note: '위치를 못 찾음' },
  ];

  return (
    <section className="admin-block regions" aria-labelledby="regions-title">
      <div className="community-section-head">
        <h3 id="regions-title">접속 지역</h3>
        <button type="button" className="regions-reload" onClick={() => load()}>
          새로 고침
        </button>
      </div>
      <p className="regions-lead">
        방문자는 화면에서 스크롤, 터치, 마우스, 키보드로 한 번이라도 움직인 사람만 하루에 한 번씩 나라와 시도별 수로 셉니다. 페이지만 열고 가는 봇은 빠져요. 털기 시도는 이상 징후 기록을 주소 대역마다 찾아 모아요. 어느 쪽도 IP 원문은 남기지 않고, 집과
        tailnet 주소는 빼요.
      </p>
      <div className="region-controls">
        <Choice label="무엇을 볼지" options={VIEWS} value={view} onChange={setView} />
        <Choice label="기간" options={RANGES} value={range} onChange={setRange} />
      </div>
      {error && <p className="community-empty">{error}</p>}
      {source && !source.geo.ready && <p className="region-warn">서버에 아직 위치 DB 가 없어 모두 &lsquo;모름&rsquo;으로 보여요. 다음 배포 때 받아 와요.</p>}
      {tally && tiles && (
        <>
          <div className="region-tiles">
            {tiles.map((tile) => (
              <div key={tile.label} className={cx('region-tile', view === 'attacks' && tile.value > 0 && 'is-hot')}>
                <p className="region-tile-label">{tile.label}</p>
                <p className="region-tile-value">{formatNumber(tile.value)}</p>
                <p className="region-tile-note">{tile.note}</p>
              </div>
            ))}
          </div>
          {addressTally && <p className="region-note">끝을 가린 주소로는 {formatNumber(addressTally.total)}곳이에요. 한 주소가 1분에 남기는 기록에는 상한이 있어 실제 요청보다 적게 보일 수 있어요.</p>}

          <div className="region-maps">
            <figure className="region-card">
              <figcaption>
                <b>대한민국</b>
                <span>많이 온 시도일수록 진한 파랑</span>
              </figcaption>
              <KoreaMap regions={tally.regions.filter((row) => row.code !== 'KR-ZZ')} unit={unit} />
            </figure>
            <figure className="region-card">
              <figcaption>
                <b>해외</b>
                <span>나라 대표 위치에 핀</span>
              </figcaption>
              <WorldMap countries={tally.countries} unit={unit} />
            </figure>
          </div>

          <div className="region-tables">
            <PlaceTable caption="시도별" place="시도" rows={tally.regions} total={tally.total} unit={unit} nameOf={regionName} addresses={addressTally && new Map(addressTally.regions.map((row) => [row.code, row.count]))} />
            <PlaceTable caption="나라별" place="나라" rows={tally.countries} total={tally.total} unit={unit} nameOf={countryName} addresses={addressTally && new Map(addressTally.countries.map((row) => [row.code, row.count]))} />
          </div>
        </>
      )}
      <p className="region-credit">
        <a href="https://db-ip.com" target="_blank" rel="noopener">
          IP Geolocation by DB-IP
        </a>{' '}
        (CC BY 4.0){source?.geo.builtAt && `, ${day(source.geo.builtAt.slice(0, 10))} 판`}. 지도:{' '}
        <a href="https://www.naturalearthdata.com" target="_blank" rel="noopener">
          Natural Earth
        </a>
      </p>
    </section>
  );
}
