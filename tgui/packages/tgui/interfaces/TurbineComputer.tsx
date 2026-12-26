import {
  Box,
  Button,
  Knob,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatPower } from 'tgui-core/format';
import { toFixed } from 'tgui-core/math';
import type { BooleanLike } from 'tgui-core/react';
import { useBackend } from '../backend';
import { Window } from '../layouts';

type TurbineComputerData = {
  is_local?: BooleanLike;
  online?: BooleanLike;
  throttle?: number;
  bearingDamage?: number;
} & TurbineBrokenData;

export const TurbineComputer = (_props) => {
  const { act, data } = useBackend<TurbineComputerData>();
  const {
    is_local,
    compressor,
    compressor_broken,
    turbine,
    turbine_broken,
    online,
    throttle,
    bearingDamage,
  } = data;
  const paired = Boolean(compressor && turbine);
  const operational = paired && !compressor_broken && !turbine_broken;
  const bearingsFailed =
    typeof bearingDamage === 'number' && bearingDamage >= 100;
  const canToggle = (operational && !bearingsFailed) || (paired && !!online);
  return (
    <Window width={400} height={415}>
      <Window.Content>
        <Section
          title="Состояние"
          buttons={
            <>
              {paired && (
                <Button
                  icon={online ? 'power-off' : 'times'}
                  selected={online}
                  disabled={!canToggle}
                  onClick={() => act('toggle_power')}
                >
                  {online ? 'Включена' : 'Выключена'}
                </Button>
              )}
              {is_local
                ? !compressor && (
                    <Button icon="link" onClick={() => act('reconnect')}>
                      Переподключить
                    </Button>
                  )
                : !!compressor && (
                    <Button icon="unlink" onClick={() => act('disconnect')}>
                      Отключить консоль
                    </Button>
                  )}
            </>
          }
        >
          {operational ? <TurbineWorking /> : <TurbineBroken />}
          {!is_local && !compressor && (
            <Box mt={1} color="label">
              Консоль не подключена к компрессору.
            </Box>
          )}
          {is_local && !paired && (
            <Box mt={1} color="label">
              Компрессор и турбина не соединены. Проверьте соединение и нажмите
              «Переподключить».
            </Box>
          )}
          {paired && !operational && (
            <Box mt={1} color="bad">
              Требуется ремонт оборудования.
            </Box>
          )}
        </Section>

        {bearingsFailed ? (
          <Stack mb="30px">
            <Stack.Item bold color="red" textAlign="center">
              Подшипники неисправны, требуется ремонт.
            </Stack.Item>
          </Stack>
        ) : (
          operational &&
          typeof throttle === 'number' && (
            <Section title="Положение дросселя">
              <Knob
                size={3}
                value={throttle}
                unit="%"
                minValue={0}
                maxValue={100}
                step={1}
                stepPixelSize={1}
                tickWhileDragging
                onChange={(e, value) =>
                  act('set_throttle', {
                    throttle: value,
                  })
                }
              />
            </Section>
          )
        )}
      </Window.Content>
    </Window>
  );
};

type TurbineBrokenData = {
  compressor: BooleanLike;
  compressor_broken?: BooleanLike;
  turbine: BooleanLike;
  turbine_broken?: BooleanLike;
};

// Element Tree for if the turbine is broken
const TurbineBroken = (_props) => {
  const { data } = useBackend<TurbineBrokenData>();
  const { compressor, compressor_broken, turbine, turbine_broken } = data;
  return (
    <LabeledList>
      <LabeledList.Item
        label="Компрессор"
        color={!compressor || compressor_broken ? 'bad' : 'good'}
      >
        {!compressor
          ? 'Не подключён'
          : compressor_broken
            ? 'Неисправен'
            : 'Готов'}
      </LabeledList.Item>
      <LabeledList.Item
        label="Турбина"
        color={!turbine || turbine_broken ? 'bad' : 'good'}
      >
        {!turbine ? 'Не подключена' : turbine_broken ? 'Неисправна' : 'Готова'}
      </LabeledList.Item>
    </LabeledList>
  );
};

type TurbineWorkingData = {
  rpm?: number;
  temperature?: number;
  power?: number;
  bearingDamage?: number;
  preBurnTemperature?: number;
  postBurnTemperature?: number;
  thermalEfficiency?: number;
  compressionRatio?: number;
  gasThroughput?: number;
};
const metric = (value: number | undefined, unit: string, scale = 1) =>
  typeof value === 'number' && Number.isFinite(value)
    ? `${toFixed(value * scale, 2)} ${unit}`
    : '—';

// Element Tree for if the turbine is working
const TurbineWorking = (_props) => {
  const { data } = useBackend<TurbineWorkingData>();
  const {
    rpm,
    temperature,
    power,
    bearingDamage,
    preBurnTemperature,
    postBurnTemperature,
    thermalEfficiency,
    compressionRatio,
    gasThroughput,
  } = data;
  return (
    <LabeledList>
      <LabeledList.Item label="Скорость турбины">
        {metric(rpm, 'об/мин')}
      </LabeledList.Item>
      <LabeledList.Item label="Степень сжатия">
        {metric(compressionRatio, ':1')}
      </LabeledList.Item>
      <LabeledList.Item label="Температура до сгорания">
        {metric(preBurnTemperature, 'К')}
      </LabeledList.Item>
      <LabeledList.Item label="Температура после сгорания">
        {metric(postBurnTemperature, 'К')}
      </LabeledList.Item>
      <LabeledList.Item label="Температура компрессора">
        {metric(temperature, 'К')}
      </LabeledList.Item>
      <LabeledList.Item label="Тепловая эффективность">
        {metric(thermalEfficiency, '%', 100)}
      </LabeledList.Item>
      <LabeledList.Item label="Расход газа">
        {metric(gasThroughput, 'моль/с', 0.5)}
      </LabeledList.Item>
      <LabeledList.Item label="Вырабатываемая мощность">
        {typeof power === 'number' && Number.isFinite(power)
          ? formatPower(power)
          : '—'}
      </LabeledList.Item>
      <LabeledList.Item label="Износ подшипников">
        {typeof bearingDamage === 'number' ? (
          <ProgressBar
            value={bearingDamage}
            minValue={0}
            maxValue={100}
            ranges={{
              good: [-Infinity, 60],
              average: [60, 90],
              bad: [90, Infinity],
            }}
          >
            {`${toFixed(bearingDamage)}%`}
          </ProgressBar>
        ) : (
          '—'
        )}
      </LabeledList.Item>
    </LabeledList>
  );
};
