# Referensi Perintah Tasmota & OpenBeken

Daftar lengkap perintah yang dikenali SDK ini, dihasilkan otomatis dari source code firmware:

- **Tasmota** — 968 perintah (commit `6876b3a`, 2026-12-26)
- **OpenBeken** — 467 perintah (commit `e7b73ac`, 2026-12-24)

Cara pakai di kode:

```ts
await d.run('Dimmer', 50);            // validasi nama + kirim (Tasmota)
await d.setChannel(1, 0);             // helper OpenBeken
await d.command('Status', 0);         // perintah apa pun tanpa validasi
searchCommands('energy', 'tasmota');  // cari nama perintah
commandArgs('AddChannel');            // format argumen OpenBeken
```

> Keberadaan perintah di katalog tidak menjamin firmware di perangkatmu memuatnya
> (tergantung build dan driver). Yang divalidasi adalah nama, bukan semua parameter.
> Regenerasi file ini dengan `python3 scripts/gen-catalog.py <path Tasmota> <path OpenBK7231T_App>` lalu `python3 scripts/gen-docs.py`.

## Tasmota

Perintah Tasmota tidak menyertakan format argumen di katalog (lihat dokumentasi resmi Tasmota untuk detail parameter).

### A

`AdcGpio`, `AdcParam`, `Add`, `AlexaCTRange`, `Altitude`, `AmpRes`, `Ap`, `ArtNet`, `ArtNetAutorun`, `ArtNetConfig`

### B

`Backlog`, `BatteryPercentage`, `Baudrate`, `Bh1750MTime`, `Bh1750Resolution`, `BLEAddrFilter`, `BLEAdv`, `BLEAlias`, `BLEConnTimeout`, `BLEDebug`, `BLEDetails`, `BLEDevices`, `BLEEnableUnsaved`, `BLEFilterNames`, `BLEMaxAge`, `BLEMinRssiLevel`, `BLEMode`, `BLEName`, `BLEOp`, `BLEPair`, `BLEPeriod`, `BLEScan`, `BlinkCount`, `BlinkTime`, `BriPreset`, `BrRestart`, `BSSId`, `ButtonDebounce`, `ButtonRetain`, `ButtonTopic`, `BuzzerActive`, `BuzzerPwm`

### C

`CalcRes`, `CanSend`, `CCS811Baseline`, `CCS811FWApp`, `CCS811HW`, `CfgDump`, `CfgPeek`, `CfgPoke`, `CfgXor`, `Channel`, `ChannelRemap`, `ClientReset`, `ClientSend`, `ClimateModeSet`, `Color`, `ControllerModeSet`, `CORS`, `CounterDebounce`, `CounterDebounceHigh`, `CounterDebounceLow`, `CounterType`, `CpuChk`, `CpuFrequency`, `CT`, `CTRange`, `CtrDutyCycleRead`, `CurrentCal`, `CurrentHigh`, `CurrentLow`, `CurrentSet`

### D

`DaliBind`, `DaliBS`, `DaliChannels`, `DaliDevice`, `DaliDeviceScan`, `DaliDimmer`, `DaliGear`, `DaliGroup`, `DaliGroupSliders`, `DaliLight`, `DaliPower`, `DaliQuery`, `DaliRetry`, `DaliScan`, `DaliSend`, `DaliTarget`, `DeepSleepTime`, `Delay`, `DevGroupName`, `DevGroupSend`, `DevGroupShare`, `DevGroupStatus`, `DevGroupTie`, `DeviceName`, `DhtDelay`, `DiagnosticModeSet`, `Dimmer`, `DimmerRange`, `DimmerStep`, `DiscoverButton`, `DiscoverOff`, `DiscoverSwitch`, `DisplayAddress`, `DisplayBatch`, `DisplayBlinkrate`, `DisplayChar`, `DisplayClear`, `DisplayClock`, `DisplayCols`, `DisplayDimmer`, `DisplayFloat`, `DisplayFloatNC`, `DisplayFont`, `DisplayHeight`, `DisplayInvert`, `DisplayLevel`, `DisplayMode`, `DisplayModel`, `DisplayNumber`, `DisplayNumberNC`, `DisplayRaw`, `DisplayRefresh`, `Displayreinit`, `DisplayRotate`, `DisplayRows`, `DisplayScrollDelay`, `DisplayScrollText`, `DisplaySevensegText`, `DisplaySevensegTextNC`, `DisplaySize`, `DisplayText`, `DisplayTextNC`, `DisplayType`, `DisplayWidth`, `DnsTimeout`, `Driver`, `DrvText`, `DS18Alias`, `DS18Rescan`, `DS18RetryRead`, `DspLine`, `DspSpeed`, `DspTest`, `DzIdx`, `DzKeyIdx`, `DzSend`, `DzSensorIdx`, `DzSwitchIdx`, `DzUpdateTimer`

### E

`Emulation`, `EnableOutputSet`, `EnergyCols`, `EnergyConfig`, `EnergyDisplay`, `EnergyExport`, `EnergyExportActive`, `EnergyRes`, `EnergyToday`, `EnergyTotal`, `EnergyUsage`, `EnergyYesterday`, `EthAddress`, `EthClockMode`, `EthDNSServer`, `Ethernet`, `EthGateway`, `EthIPAddress`, `EthSpiFreq`, `EthSubnetmask`, `EthType`, `Event`, `Exception`, `ExsChLock`, `ExsDimm`, `ExsDimms`, `ExsDimmTbl`, `ExsDimmVal`, `ExsState`

### F

`Fade`, `FanSpeed`, `FileDownload`, `FileLog`, `FileUpload`, `FlashDump`, `FlashMode`, `FN`, `FpCount`, `FpDelete`, `FpEnroll`, `FramErase`, `FramInfo`, `FramRead`, `FramReadFormat`, `FramReadString`, `FramWrite`, `FramWriteString`, `FreeMem`, `FreqRes`, `FrequencyCal`, `FrequencySet`, `FriendlyName`, `FullTopic`

### G

`GaugePercent`, `GaugeSet`, `GaugeZero`, `GlobalHum`, `GlobalPress`, `GlobalTemp`, `GM861Dump`, `GM861Reset`, `GM861Save`, `GM861Zone`, `GPIO`, `GPIORead`, `GPIOs`, `GroupTopic`, `GVPort`, `GVSampling`, `GVUrl`, `GVViewer`

### H

`HdmiAddr`, `HdmiSend`, `HdmiSendRaw`, `HdmiType`, `Help`, `historiquechanged`, `historiquefull`, `historiquelimit`, `historiquenoraw`, `historiqueskip`, `historiquestandard`, `historiquestats`, `HM10AT`, `HM10Auto`, `HM10Baud`, `HM10Beacon`, `HM10Block`, `HM10Option`, `HM10Page`, `HM10Period`, `HM10Scan`, `HM10Time`, `HostedLoad`, `HostedOta`, `Hostname`, `HotPlug`, `HSBColor`, `HumOffset`, `HumRes`, `HwDump`

### I

`I2CClock`, `I2CDriver`, `I2CRead`, `I2CScan`, `I2CStretch`, `I2CWrite`, `I2SBridge`, `I2SConfig`, `I2SGain`, `I2SLoop`, `I2SMic`, `I2SPause`, `I2SPlay`, `I2SRec`, `I2SRtttl`, `I2SSay`, `I2SStop`, `I2SStream`, `I2STime`, `I2SWR`, `IBEACONclear`, `IBEACONonlyaliased`, `IBEACONperiod`, `IBEACONtimeout`, `If`, `IfxBucket`, `IfxDatabase`, `IfxFeed`, `IfxHost`, `IfxLog`, `IfxOrg`, `IfxPassword`, `IfxPeriod`, `IfxPort`, `IfxRP`, `IfxSensor`, `IfxToken`, `IfxUser`, `IgnoreBeacon`, `IgnoreChan`, `IgnoreKey`, `IgnoreMjyd2s`, `IgnoreNlight`, `IgnorePage`, `IgnoreScan`, `IgnoreUse`, `Info`, `InfoRetain`, `InputSwitchSet`, `InputSwitchUse`, `Interlock`, `IPAddress`, `IRHVAC`, `IRSend`

### J

`Json`, `JsonPP`

### K

`KeeloqSendButton`, `KeeloqSendRaw`, `KeeloqSet`, `Knx_CB`, `Knx_Enabled`, `Knx_Enhanced`, `Knx_GA`, `Knx_PA`, `KnxTx_Byte`, `KnxTx_Cmnd`, `KnxTx_Double`, `KnxTx_Float`, `KnxTx_Scene`, `KnxTx_Val`

### L

`L1MusicSync`, `Latitude`, `LD2402_AutoGain`, `LD2402_AutoUpdate`, `LD2402_Follow`, `LD2402_Help`, `LD2402_Mode`, `LD2402_ReRead`, `LD2402_Save`, `LD2402_SetCommon`, `LD2402_SetMicro`, `LD2402_SetMotion`, `LD2402_Status`, `LD2410Duration`, `LD2410EngineeringEnd`, `LD2410EngineeringStart`, `LD2410Get`, `LD2410MovingSens`, `LD2410S_AutoUpdate`, `LD2410S_Follow`, `LD2410S_Help`, `LD2410S_Out_Mode`, `LD2410S_Parameters`, `LD2410S_ReRead`, `LD2410S_SetCommon`, `LD2410S_SetHold`, `LD2410S_SetTrigger`, `LD2410StaticSens`, `Ldo`, `Led`, `LedMask`, `LedPower`, `LedPwmMode`, `LedPwmOff`, `LedPwmOn`, `LedState`, `LedTable`, `Location`, `LocationClear`, `LocationRot`, `LocationScale`, `LogHost`, `LogPort`, `Longitude`, `LoRaCommand`, `LoRaConfig`, `LoRaInit`, `LoRaOption`, `LoRaSend`, `LoRaWanAppKey`, `LoRaWanBridge`, `LoRaWanDecoder`, `LoRaWanName`, `LoRaWanNode`, `LoRaWanSend`

### M

`MagicSwitchPulse`, `MagicSwitchWindow`, `Marbella`, `MaxEnergy`, `MaxEnergyStart`, `MaxPower`, `MaxPowerHold`, `MaxPowerWindow`, `Mcp41NvWiper`, `Mcp41Reset`, `Mcp41Tcon`, `Mcp41Wiper`, `Mem`, `MemDump`, `MeshBroker`, `MeshChannel`, `MeshInterval`, `MeshNode`, `MeshPeer`, `MI32Battery`, `MI32Block`, `MI32Key`, `MI32Keys`, `MI32Option`, `MI32Page`, `MI32Period`, `MI32Time`, `MI32Topic`, `MI32Unit`, `ModbusBaudrate`, `ModbusSend`, `ModbusSerialConfig`, `ModbusSerialTimeout`, `ModbusTCPConnect`, `ModbusTCPMqtt`, `ModbusTCPStart`, `Module`, `ModuleAddress`, `Modules`, `MotorMIS`, `MotorMove`, `MotorRotate`, `MotorRPM`, `MotorSPR`, `MotorTurn`, `MqttClient`, `MqttDetachRelay`, `MqttFingerprint`, `MqttHost`, `MqttJSONOnly`, `MqttKeepAlive`, `MqttLog`, `MqttNoRetain`, `MqttPassword`, `MqttPort`, `MqttRetry`, `MqttTimeout`, `MqttTLS`, `MqttTLSFingerprint`, `MqttUser`, `MqttWifiTimeout`, `Mult`, `MultiPWM`

### N

`NPBit`, `NPBitL`, `NPBoost`, `NPChlorine`, `NPCLRes`, `NPControl`, `NPEscape`, `NPExec`, `NPFiltration`, `NPFiltrationmode`, `NPFiltrationspeed`, `NPgPerh`, `NPHydrolysis`, `NPIonization`, `NPIONRes`, `NPLight`, `NPOnError`, `NPpH`, `NPpHMax`, `NPpHMin`, `NPPHRes`, `NPRead`, `NPReadL`, `NPReadLSB`, `NPReadMSB`, `NPRedox`, `NPResult`, `NPSave`, `NPSetOption`, `NPSO`, `NPTelePeriod`, `NPTime`, `NPWrite`, `NPWriteL`, `NPWriteLSB`, `NPWriteMSB`, `NtpServer`

### O

`ot_blor`, `ot_ch`, `ot_dhw`, `ot_flags`, `ot_report`, `ot_save_setpoints`, `ot_tboiler`, `ot_twater`, `OtaUrl`, `OutputRelaySet`

### P

`Palette`, `Password`, `PDCurrent`, `PDOutput`, `PDVoltage`, `PerfLevelAutotune`, `PidAuto`, `PidDSmooth`, `PidInitint`, `PidManualPower`, `PidMaxInterval`, `PidPb`, `PidPv`, `PidShutdown`, `PidSp`, `PidTd`, `PidTi`, `PidUpdateSecs`, `Ping`, `PipSolarBaudRate`, `PipSolarCUSTOM`, `PipSolarDAT`, `PipSolarPollValues`, `PipSolarQED`, `PipSolarQEH`, `PipSolarQEM`, `PipSolarQET`, `PipSolarQEY`, `PipSolarQFLAG`, `PipSolarQPIRI`, `PipSolarQT`, `PipSolarSerialConfig`, `Pixels`, `PixelType`, `Power`, `powerautodisturber`, `powerautonf`, `powerautonfmax`, `PowerCal`, `powercalibrate`, `powerdefault`, `PowerDelta`, `powerdisttime`, `powerdisturber`, `powerdynamic`, `powergain`, `PowerHigh`, `powerinttime`, `powerlightevent`, `PowerLock`, `PowerLow`, `powernftime`, `powernoirqevent`, `PowerOnFade`, `PowerOnState`, `powerpersist`, `powerres`, `PowerRetain`, `PowerSet`, `powersetgain`, `powersetminstage`, `powersetml`, `powersetnf`, `powersetrej`, `powersettings`, `powersettunecaps`, `powersetwdth`, `Prefix`, `PressRes`, `PropBandSet`, `Publish`, `PulseTime`, `PWM`, `PWMCT`, `PWMDimmerPWMs`, `PWMFrequency`, `PWMRange`

### R

`RC522Reset`, `RC522Status`, `RC522Watchdog`, `Reset`, `Restart`, `RfCode`, `RfHigh`, `RfHost`, `RfKey`, `RfLow`, `RfProtocol`, `RfRaw`, `RfSend`, `RfSync`, `RfTimeout`, `RGBWWTable`, `RgxAddress`, `RgxClients`, `RgxEthernet`, `RgxNAPT`, `RgxPassword`, `RgxPort`, `RgxSSId`, `RgxState`, `RgxSubnet`, `Rotation`, `RtcDump`, `RtcNtpServer`, `Rule`, `RuleTimer`

### S

`SaveData`, `SBaudrate`, `Scale`, `Scd30Alt`, `Scd30Auto`, `Scd30Cal`, `Scd30Int`, `Scd30Pres`, `Scd30TOff`, `Scd40Alt`, `Scd40Auto`, `Scd40Cal`, `Scd40Fact`, `Scd40Pers`, `Scd40Pres`, `Scd40Rein`, `Scd40Sing`, `Scd40SRHT`, `Scd40StLP`, `Scd40Stop`, `Scd40Strt`, `Scd40Test`, `Scd40TOff`, `Scheme`, `ScriptScriptSize`, `ScriptSubscribe`, `ScriptSUBTEST`, `ScriptUnsubscribe`, `SeeEncColor`, `SeeEncSet`, `SelectReset`, `SelectScan`, `SelectSet`, `SelectSleep`, `SelectWake`, `Sen6xAlt`, `Sen6xCal`, `Sen6xClean`, `Sen6xHeat`, `Sen6xNoxTune`, `Sen6xPres`, `Sen6xTempAcc`, `Sen6xTempOff`, `Sen6xVocState`, `Sen6xVocTune`, `Sendmail`, `Sensor`, `SensorInputSet`, `SensorRetain`, `SequenceOffset`, `SerBufSize`, `SerialBuffer`, `SerialConfig`, `SerialDelimiter`, `SerialLog`, `SerialSend`, `SetOption`, `SetSensor`, `ShdLeadingEdge`, `ShdWarmupBrightness`, `ShdWarmupTime`, `Shift595DeviceCount`, `ShowHeap`, `ShutterButton`, `ShutterCalibration`, `ShutterChange`, `ShutterClose`, `ShutterCloseDuration`, `ShutterCloseEndStopTime`, `ShutterFrequency`, `ShutterInvert`, `ShutterInvertWebButtons`, `ShutterLock`, `ShutterMode`, `ShutterMotorDelay`, `ShutterMotorStop`, `ShutterOpen`, `ShutterOpenDuration`, `ShutterOpenEndStopTime`, `ShutterPosition`, `ShutterPWMRange`, `ShutterRelay`, `ShutterSetClose`, `ShutterSetHalfway`, `ShutterSetOpen`, `ShutterSetPosition`, `ShutterSetup`, `ShutterStop`, `ShutterStopClose`, `ShutterStopOpen`, `ShutterStopPosition`, `ShutterStopRelay`, `ShutterStopToggle`, `ShutterStopToggleDir`, `ShutterTilt`, `ShutterTiltChange`, `ShutterTiltConfig`, `ShutterToggle`, `ShutterToggleDir`, `ShutterUnitTest`, `Sleep`, `SO`, `SOSet`, `Speed`, `SpeedUnit`, `SSerialBuffer`, `SSerialConfig`, `SSerialMode`, `SSerialSend`, `SSId`, `SSPMDisplay`, `SSPMDump`, `SSPMEnergy`, `SSPMEnergyTotal`, `SSPMEnergyYesterday`, `SSPMHistory`, `SSPMIamHere`, `SSPMLog`, `SSPMMap`, `SSPMOverload`, `SSPMPowerOnState`, `SSPMReset`, `SSPMScan`, `SSPMSend`, `SSPMSimulate`, `State`, `StateEmergencySet`, `StateRetain`, `StateText`, `Status`, `StatusRetainFileUpload`, `StccCal`, `StccPres`, `StccReset`, `StccRHT`, `StepPixels`, `Sub`, `Subscribe`, `Sunrise`, `SwitchDebounce`, `SwitchMode`, `SwitchRetain`, `SwitchText`, `SwitchTopic`, `SysLog`

### T

`Tariff`, `TCPBaudrate`, `TCPConfig`, `TCPConnect`, `TCPStart`, `TCPStatus`, `TelePeriod`, `TelnetBuffer`, `TelnetColor`, `TempAntiWindupResetSet`, `TempFormatSet`, `TempFrostProtectSet`, `TempHystSet`, `Template`, `TempMeasuredGrdRead`, `TempMeasuredSet`, `TempOffset`, `TempRampupPiAccErrSet`, `TempRes`, `TempRupDeltInSet`, `TempRupDeltOutSet`, `TempTargetSet`, `TeraTerm`, `ThermostatModeSet`, `Time`, `TimeAllowRampupSet`, `TimedPower`, `TimeDst`, `TimeManualToAutoSet`, `TimeMaxActionSet`, `TimeMinActionSet`, `TimeMinTurnoffActionSet`, `TimePiCycleSet`, `TimePiIntegrRead`, `TimePiProportRead`, `Timeprop_SetPower_`, `TimepropSetCycleTime`, `TimepropSetDeadTime`, `TimepropSetFallbackPower`, `TimepropSetMaxUpdateInterval`, `TimepropSetOutputInvert`, `Timer`, `TimeRampupCycleSet`, `TimeRampupMaxSet`, `TimeResetSet`, `Timers`, `TimeSensLostSet`, `TimeStd`, `Timezone`, `TLSKey`, `TmChatId`, `TmFingerprint`, `TmPoll`, `TmSend`, `TmState`, `TmToken`, `Topic`, `TouchCal`, `TouchThres`, `TrackDAC`, `TrackDevice`, `TrackEQ`, `TrackFolder`, `TrackPause`, `TrackPlay`, `TrackReset`, `TrackStop`, `TrackVolume`, `TWAISend`

### U

`UfsDelete`, `UfsFree`, `UfsFTP`, `UfsList`, `UfsRename`, `UfsRun`, `UfsServe`, `UfsSize`, `UfsType`, `UNDOCA`, `Unsubscribe`, `Upgrade`, `Upload`

### V

`Var`, `VirtualCT`, `VoltageCal`, `VoltageHigh`, `VoltageLow`, `VoltageSet`, `VoltRes`, `VRelay`

### W

`Wakeup`, `WakeUpDuration`, `WattRes`, `WCAEC`, `WCAECDSP`, `WCAECValue`, `WCAELevel`, `WCAGC`, `WCAGCGain`, `WCAppendPic`, `WCAuth`, `WCAWB`, `WCAWBGain`, `WCBerryframes`, `WCBPC`, `WCBrightness`, `WCClock`, `WCColorbar`, `WcConfig`, `WCContrast`, `WCConvertFrame`, `WCDCW`, `WCFeature`, `WCFlip`, `WCGainCeiling`, `WCGammaCorrect`, `WCGetframe`, `WCGetMotionPixels`, `WCGetpicstore`, `WCInit`, `WCInterrupt`, `WCLensCorrect`, `WCMenuVideoDisable`, `WCMirror`, `WCPoweroff`, `WcQuality`, `WcRes`, `WCResolution`, `WCRtsp`, `WCSaturation`, `WCSavePic`, `WcSession`, `WCSetDefaults`, `WCSetmotiondetect`, `WCSetOptions`, `WCSetPicture`, `WCSpecialEffect`, `WCStarttask`, `WCStats`, `WcStatus`, `WcStop`, `WCStoptask`, `WcStream`, `WCStream`, `WCWBMode`, `WcWindow`, `WCWPC`, `WebButton`, `WebCanvas`, `WebColor`, `WebGetConfig`, `WebLog`, `WebPassword`, `WebQuery`, `WebRefresh`, `WebRun`, `WebSend`, `WebSensor`, `Webserver`, `WebTime`, `WeightRes`, `WGConnect`, `WGStop`, `White`, `WhiteBlend`, `Width`, `WieAllReset`, `WieBitTime`, `WieInterBitTime`, `WieSend`, `WieTag`, `WieTagGap`, `WieTagSize`, `WieTimeReset`, `Wifi`, `WifiConfig`, `WifiNoSleep`, `WifiPower`, `WiFiScan`, `WiFiTest`, `Wiper`

### X

`XReceive`, `XSend`

### Z

`ZbAttrDump`, `ZbBind`, `ZbBindState`, `ZbCIE`, `ZbConfig`, `ZbData`, `ZbDeviceTopic`, `ZbEmulation`, `ZbEndpointSuffix`, `ZbEndpointTopic`, `ZbEnroll`, `ZbEZSPReceive`, `ZbEZSPSend`, `ZbForget`, `ZbInfo`, `ZbLeave`, `ZbLight`, `ZbListen`, `ZbLoad`, `ZbLoadDump`, `ZbMap`, `ZbModelId`, `ZbName`, `ZbNameKey`, `ZbNameTopic`, `ZbNoAutoBind`, `ZbNoAutoQuery`, `ZbNoPrefix`, `ZbOccupancy`, `ZbOmitDevice`, `ZbPermitJoin`, `ZbPing`, `ZbProbe`, `ZbReceivedTopic`, `ZbReset`, `ZbRestore`, `ZbSave`, `ZbScan`, `ZbSend`, `ZbStatus`, `ZbUnbind`, `ZbUnload`, `ZbZNPReceive`, `ZbZNPSend`, `ZCDimmerGateTime`, `ZCDimmerSet`

## OpenBeken

Format argumen mengikuti `//cmddetail` di source code OpenBeken. Tanda `[]` berarti placeholder argumen; `—` berarti tanpa argumen.

OpenBeken juga menerima perintah kompatibilitas Tasmota seperti `POWER<n>`, `POWER1`, `Backlog`, dan `Status`.

### A

| Perintah | Argumen |
|---|---|
| `AB_Map` | `[int]` |
| `ACMode` | `[Mode]` |
| `ADCSmoother` | `[Pindex] [TotalSamples] [SampleIntervalMS] [TargetChannelADCValue] [MarginValue] [TargetChannel0or1]` |
| `add_dimmer` | `[Value][AddMode]` |
| `add_temperature` | `[DeltaValue][bWrapAroundInsteadOfHold]` |
| `AddChangeHandler` | `[Variable][Relation][Constant][Command]` |
| `AddChannel` | `[ChannelIndex][ValueToAdd][ClampMin][ClampMax][bWrapInsteadOfClamp]` |
| `addClockEvent` | `[TimerSeconds or Time or sunrise or sunset] [WeekDayFlags] [UniqueIDForRemoval][Command]` |
| `AddEventHandler` | `[EventName][EventArgument][CommandToRun]` |
| `addI2CDevice_ADS1115` | — |
| `addI2CDevice_LCD_PCF8574` | — |
| `addI2CDevice_LCM1602` | — |
| `addI2CDevice_MCP23017` | — |
| `addI2CDevice_TC74` | — |
| `addRepeatingEvent` | `[IntervalSeconds][RepeatsOr-1][CommandToRun]` |
| `addRepeatingEventID` | `[IntervalSeconds][RepeatsOr-1][UserID][CommandToRun]` |
| `addRepeatingEventUID` | `[IntervalSeconds][RepeatsOr-1][UserID][CommandToRun]` |
| `AHT2X_Calibrate` | `[DeltaTemp][DeltaHumidity]` |
| `AHT2X_Cycle` | `[IntervalSeconds]` |
| `AHT2X_Measure` | — |
| `AHT2X_Reinit` | — |
| `alias` | `[Alias][Command with spaces]` |
| `aliasMem` | — |
| `Anim` | `[AnimationIndex]` |
| `AnimSpeed` | `[Interval]` |

### B

| Perintah | Argumen |
|---|---|
| `backlog` | `[string of commands separated with ;]` |
| `Battery_cycle` | `[int]` |
| `Battery_Setup` | `[minbatt][maxbatt][V_divider][Vref][AD Bits]` |
| `berry` | `[Berry code]` |
| `BKAudioClose` | — |
| `BKAudioDump` | — |
| `BKAudioGain` | `[Gain]` |
| `BKAudioInfo` | — |
| `BKAudioOpen` | `[ModeBits][Rate]` |
| `BL0939_ClearEnergy` | `[a\|b\|all]` |
| `BL0939_ReadReg` | `[Register]` |
| `BL0939_SetCurrent` | `[a\|b] [Current]` |
| `BL0939_SetCurrentA` | `[Current]` |
| `BL0939_SetCurrentB` | `[Current]` |
| `BL0939_SetEnergy` | `[ImportA] [ExportA] [ImportB] [ExportB]` |
| `BL0939_SetPower` | `[a\|b] [Power]` |
| `BL0939_SetPowerA` | `[Power]` |
| `BL0939_SetPowerB` | `[Power]` |
| `BL0939_SetVoltage` | `[Voltage]` |
| `BL0939_Status` | — |
| `BL0939_WriteReg` | `[Register] [Value]` |
| `BL0942opts` | `opts` |
| `BMPI2C_Calibrate` | `[DeltaTemp][DeltaPressure][DeltaHumidity]` |
| `BMPI2C_Configure` | `[Mode][TempSampling][PressureSampling][HumSampling][IIRFilter][StandbyTime]` |
| `BMPI2C_Cycle` | `[IntervalSeconds]` |
| `BP1658CJ_Current` | `[MaxCurrentRGB][MaxCurrentCW]` |
| `BP1658CJ_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `BP1658CJ_RGBCW` | `[HexColor]` |
| `BP5758D_Current` | `[MaxCurrentRGB][MaxCurrentCW]` |
| `BP5758D_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `BP5758D_RGBCW` | `[HexColor]` |
| `BridgePulseLength` | `[FloatValue]` |
| `BTDeinit` | — |
| `BTFilterDuplicates` | `[isActive]` |
| `BTInit` | — |
| `BTProxyConnect` | `[MAC] [addrType]` |
| `BTProxyDisconnect` | — |
| `BTProxyLeds` | `[redChannel] [blueChannel]` |
| `BTProxyStatus` | — |
| `BTSetScanMode` | `[isActive]` |
| `BTSetWindowInterval` | `[window] [interval]` |
| `BTStartScan` | — |
| `BTStopScan` | — |
| `Buzzer` | `CMD_Buzzer` |

### C

| Perintah | Argumen |
|---|---|
| `CAM_Show_Timestamp` | `CMD_ShowTimestamp` |
| `cancelRepeatingEvent` | `[UserIDInteger]` |
| `Ch` | `[InputValue]` |
| `ChargeChannel` | `[ChannelIndex]` |
| `ChargeEnable` | `[0or1]` |
| `ChargeState` | — |
| `chart_add` | `[ntp_time][val1][val2]...[valN]` |
| `chart_addNow` | `[val1][val2]...[valN]` |
| `chart_create` | `[max_samples][num_vars][num_axes]` |
| `chart_setAxis` | `[axis_index][name][flags][label]` |
| `chart_setVar` | `[var_index][title][axis]` |
| `Choice` | `[IndexToExecute][Option0][Option1][Option2][OptionN][etc]` |
| `chSetupLimit` | `[limitChannelIndex] [maxAllowedLimitChannelDelta] [timeoutOr-1] [commandToRun]` |
| `CHT_Alert` | `[TempDiff][HumDiff][Freq][FQ]` |
| `CHT_Calibrate` | `[DeltaTemp][DeltaHumidity]` |
| `CHT_Cycle` | `[IntervalSeconds]` |
| `ClampChannel` | `[ChannelIndex][Min][Max]` |
| `clear_energy` | `TODO` |
| `clearAll` | — |
| `clearAllHandlers` | — |
| `clearClockEvents` | — |
| `clearConfig` | — |
| `clearIO` | — |
| `ClearNoPingTime` | — |
| `clearRepeatingEvents` | — |
| `clock_calcDST` | ` Depreciated! Only for backward compatibility! Please use 'TIME_setDST' in the future!` |
| `Color` | `[HexValue]` |
| `ConsumptionThreshold` | `[FloatValue]` |
| `crashNull` | — |
| `CT` | `[TempValue]` |
| `CTRange` | `[MinRange][MaxRange]` |
| `CurrentSet` | `Current` |

### D

| Perintah | Argumen |
|---|---|
| `DDP_Send` | `IPv4 pixelSize delayMs hexData` |
| `DeepSleep` | `[Seconds]` |
| `delay_ms` | `[ValueMS]` |
| `delay_s` | `[ValueSeconds]` |
| `DGR_SendBrightness` | `[GroupName][Brightness]` |
| `DGR_SendFixedColor` | `[GroupName][TasColorIndex]` |
| `DGR_SendPower` | `[GroupName][ChannelValues][ChannelsCount]` |
| `DGR_SendRGBCW` | `[GroupName][HexRGBCW]` |
| `Dimmer` | `[Value]` |
| `DimmerDelta` | `[DeltaValue]` |
| `Display` | `CMD_Display` |
| `DS1820_FULL_scansensors` | `-` |
| `DS1820_FULL_SetResolution` | `[int]` |
| `DS1820_FULL_setsensor` | `DS18B20-Addr GPIO name [channel]` |
| `DS1820_SetResolution` | `[int]` |
| `DS3231_GetEpoch` | `-` |
| `DS3231_GetTime` | `-` |
| `DS3231_SetEpoch` | `<epoch>` |
| `DS3231_SetTime` | `<hours> <minutes> <seconds> <day> <month> <year>` |
| `DSEdge` | `[edgeCode][optionalPinIndex]` |
| `DSTime` | `[timeSeconds][optionalAutoWakeUpTimeSeconds]` |

### E

| Perintah | Argumen |
|---|---|
| `echo` | `[Message]` |
| `EEPROM_Dump` | `TODO` |
| `EEPROM_Read` | `TODO` |
| `EEPROM_WriteHex` | `TODO` |
| `EnergyCntReset` | `[OptionalNewValue][sensorix]` |
| `exec` | `[Filename]` |
| `ExitSimulator` | — |

### F

| Perintah | Argumen |
|---|---|
| `fakeTuyaPacket` | `[HexString]` |
| `FANMode` | `CMD_FANMode` |
| `flags` | `[IntegerValue]` |
| `FriendlyName` | `[Name]` |
| `FullBootTime` | `[Value]` |

### G

| Perintah | Argumen |
|---|---|
| `Gen` | `Gen` |
| `GetChannel` | `[ChannelIndex]` |
| `getPin` | `string` |
| `GetReadings` | — |
| `GirierMCU_setBaudRate` | `TODO` |
| `goto` | `[LabelStr]` |

### H

| Perintah | Argumen |
|---|---|
| `HLW8112_a` | `TODO` |
| `HLW8112_c` | `TODO` |
| `HLW8112_print_coeff` | `TODO` |
| `HLW8112_read_reg` | `TODO` |
| `HLW8112_SetClock` | `TODO` |
| `HLW8112_SetEnergyStat` | `TODO` |
| `HLW8112_SetResistorGain` | `TODO` |
| `HLW8112_write_reg` | `TODO` |
| `HSBColor` | `[H][S][B]` |
| `HSBColor1` | `[Hue]` |
| `HSBColor2` | `[Saturation]` |
| `HSBColor3` | `[Brightness]` |
| `HT16K33_Blink` | `HT16K33_Blink` |
| `HT16K33_Brightness` | `HT16K33_Brightness` |
| `HT16K33_Char` | `HT16K33_Char` |
| `HT16K33_Print` | `HT16K33_Print` |
| `HT16K33_Raw` | `HT16K33_Raw` |
| `HT16K33_Test` | `HT16K33_Test` |

### I

| Perintah | Argumen |
|---|---|
| `if` | `[Condition]['then'][CommandA]['else'][CommandB]` |
| `IndexRefreshInterval` | `[Interval]` |

### J

| Perintah | Argumen |
|---|---|
| `Json` | `json array of commands` |
| `json_test` | — |

### K

| Perintah | Argumen |
|---|---|
| `KP18058_Current` | `[RGBLimit][CWLimit]` |
| `KP18058_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `KP18058_RGBCW` | `[HexColor]` |

### L

| Perintah | Argumen |
|---|---|
| `lcd_clear` | — |
| `lcd_clearAndGoto` | — |
| `lcd_goto` | — |
| `lcd_print` | — |
| `lcd_printFloat` | — |
| `lcd_printInt` | — |
| `led_basecolor_rgb` | `[HexValue]` |
| `led_basecolor_rgbcw` | `[HexValue]` |
| `led_colorBlendLimit` | `[Limit]` |
| `led_colorMult` | `[Value]` |
| `led_dimmer` | `[Value]` |
| `led_dimmerScale` | `[Scale]` |
| `led_enableAll` | `[1or0orToggle]` |
| `led_finishFullLerp` | — |
| `led_gammaCtrl` | `sub-cmd [par]` |
| `led_hue` | `[Value]` |
| `led_lerpSpeed` | `[LerpSpeed]` |
| `LED_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `led_nextColor` | — |
| `led_saturation` | `[Value]` |
| `led_saveInterval` | `[IntervalSeconds]` |
| `led_temperature` | `[TempValue]` |
| `lfs_append` | `[FileName][String]` |
| `lfs_appendFloat` | `[FileName][Float]` |
| `lfs_appendInt` | `[FileName][Int]` |
| `lfs_appendLine` | `[FileName][String]` |
| `lfs_format` | — |
| `lfs_mkdir` | `CMD_LFS_MakeDirectory` |
| `lfs_mount` | — |
| `lfs_remove` | `[FileName]` |
| `lfs_size` | `[MaxSize]` |
| `lfs_test1` | `[FileName]` |
| `lfs_test2` | `[FileName]` |
| `lfs_test3` | `[FileName]` |
| `lfs_unmount` | — |
| `lfs_write` | `[FileName][String]` |
| `lfs_writeLine` | `[FileName][String]` |
| `linkGirierMCUOutputToChannel` | `TODO` |
| `linkTuyaMCUOutputToChannel` | `[dpId][varType][channelID][obkFlags-Optional][mult-optional][bInverse-Optional][delta-Optional][delta2][delta3]` |
| `listClockEvents` | — |
| `listEventHandlers` | — |
| `listRepeatingEvents` | — |
| `listScripts` | — |
| `logdelay` | `[Value]` |
| `logfeature` | `[Index][1or0]` |
| `loglevel` | `[Value]` |
| `logport` | `[Index]` |
| `logStartup2lfs` | `[Seconds - default: 10s] [repetitions - default 1]` |
| `logtype` | `[TypeStr]` |
| `LTR_ALS` | `[gain] [integration] [repeat]` |
| `LTR_Cycle` | `[IntervalSeconds]` |
| `LTR_INT` | `[enable] [als_low] [als_high] [persistance]` |

### M

| Perintah | Argumen |
|---|---|
| `Map` | `[TargetChannel][InputValue][InMin][InMax][OutMin][OutMax]` |
| `MapRanges` | `[TargetChannel][InputValue][RangeVal0][RangeVal1][RangeValN]` |
| `MAX72XX_Clear` | `TODO` |
| `MAX72XX_Print` | `DRV_MAX72XX_Print` |
| `MAX72XX_refresh` | `TODO` |
| `MAX72XX_Scroll` | `DRV_MAX72XX_Scroll` |
| `MAX72XX_SetPixel` | `TODO` |
| `MAX72XX_Setup` | `[clk][cs][din][segments]` |
| `MAX72XXClock_Animate` | `TODO` |
| `MCP23017_MapPinToChannel` | — |
| `MCP9808_Adr` | `[HexAdr]` |
| `MCP9808_AlertMin` | `[MinT] [OptionalBActiveHigh]` |
| `MCP9808_AlertRange` | `[MinT] [MaxT] [OptionalBActiveHigh]` |
| `MCP9808_Calibrate` | `[DeltaTemperature]` |
| `MCP9808_Cycle` | `[DelayInSeconds]` |
| `mqtt_broadcastInterval` | `[ValueSeconds]` |
| `mqtt_broadcastItemsPerSec` | `[PublishCountPerSecond]` |
| `MqttClient` | `[ValueString]` |
| `MqttGroup` | `[ValueString]` |
| `MqttHost` | `[ValueString]` |
| `MqttPassword` | `[ValueString]` |
| `MqttUser` | `[ValueString]` |

### N

| Perintah | Argumen |
|---|---|
| `ntp_info` | — |
| `ntp_setLatLong` | `[Latlong]` |
| `ntp_setServer` | `[ServerIP]` |
| `ntp_timeZoneOfs` | `[Value]` |

### O

| Perintah | Argumen |
|---|---|
| `obkDeviceList` | — |
| `OpenAP` | — |
| `ota_http` | `[HTTP_URL]` |
| `owm_channels` | `[temperature][humidity][pressure]` |
| `owm_request` | — |
| `owm_setup` | `[lat][lng][api_key]` |

### P

| Perintah | Argumen |
|---|---|
| `Password1` | `[ValueString]` |
| `PinDeepSleep` | `[OptionalTimerForWakeup]` |
| `PingHost` | `[IPStr]` |
| `PingInterval` | `[IntegerSeconds]` |
| `power` | `[OnorOfforToggle]` |
| `powerAll` | — |
| `PowerMax` | `[MaxPowerInW]` |
| `PowerSave` | `[Optional 1 or 0, by default 1 is assumed]` |
| `PowerSave_WFI` | `[Optional 1 or 0, by default 1 is assumed]` |
| `PowerSet` | `Power` |
| `publish` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `publishAll` | — |
| `publishBenchmark` | — |
| `publishChannel` | `[ChannelIndex]` |
| `publishChannels` | — |
| `publishDriver` | `TODO` |
| `publishFile` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `publishFloat` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `publishInt` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `PWMFrequency` | `[FrequencyInHz]` |
| `PWMG_Raw` | — |
| `PWMG_Set` | `Duty1Percent Duty2Percent DeadTimePercent Frequency PinA PinB` |

### R

| Perintah | Argumen |
|---|---|
| `reboot` | — |
| `removeClockEvent` | `[ID]` |
| `resetSVM` | — |
| `restart` | — |
| `Result` | — |
| `return` | — |
| `RTCTime` | — |

### S

| Perintah | Argumen |
|---|---|
| `SafeMode` | `[OptionalDelayBeforeRestart]` |
| `scanI2C` | `[Soft/I2C1/I2C2]` |
| `scheduleHADiscovery` | `[Seconds]` |
| `SDCardDetectPin` | `[Pin][ActiveLow]` |
| `SDCardDump` | `[Offset]` |
| `SDCardFormat` | `[SectorCount]` |
| `SDCardFs` | `[Enable]` |
| `SDCardFsBase` | `[StartLBA]` |
| `SDCardInfo` | — |
| `SDCardMount` | — |
| `SDCardRead` | `[Block][Count]` |
| `SDCardUnmount` | — |
| `SDCardZero` | `[Block][Count]` |
| `sendGet` | `[TargetURL]` |
| `SendIR2` | `CMD_IR2_SendIR2` |
| `sendPOST` | `[TargetURL] [HTTP Port] [Content Type] [Post Content]` |
| `Sensor` | — |
| `setButtonColor` | `[ButtonIndex][Color]` |
| `setButtonCommand` | `[ButtonIndex][Command]` |
| `setButtonEnabled` | `[ButtonIndex][1or0]` |
| `setButtonHoldRepeat` | `[Value]` |
| `setButtonLabel` | `[ButtonIndex][Label]` |
| `setButtonTimes` | `[ValLongPress][ValShortPress][ValRepeat]` |
| `SetChannel` | `[ChannelIndex][ChannelValue]` |
| `SetChannelEnum` | `[ChannelIndex][Value:Title][Value:Title]` |
| `SetChannelFloat` | `[ChannelIndex][ChannelValue]` |
| `SetChannelLabel` | `[ChannelIndex][Str][bHideTogglePrefix]` |
| `SetChannelPrivate` | `[ChannelIndex][bPrivate]` |
| `setChannelType` | `[ChannelIndex][TypeString]` |
| `SetChannelVisible` | `[ChannelIndex][bVisible]` |
| `SetFlag` | `[FlagIndex][0or1]` |
| `SetFlash` | `[FlashIndex][FlashValue]` |
| `setMovingAvg` | `MovingAvg` |
| `setMutex` | `index channel delayMs pinDown pinUp` |
| `SetPinChannel` | `[PinIndex][ChannelIndex][optionalChannel2Index]` |
| `SetPinRole` | `[PinRole][RoleIndexOrName]` |
| `setStartupSSID` | `[Value]` |
| `setStartupSSIDChannel` | `[Value]` |
| `SetStartValue` | `[Channel][Value]` |
| `SetUARTPins` | `[rx pin] [tx pin] [rts pin] [cts pin]` |
| `SetupEnergyStats` | `[Enable1or0][SampleTime][SampleCount][JSonEnable]` |
| `SetupIR2` | `[myPeriodUs] [dutyOnFrac] [dutyOffFrac] [txPin]` |
| `SetupTestPower` | `[fakeVoltage] [FakeCurrent] [FakePower] [FakeFrequency] [bAllowRandom]` |
| `SGP_cycle` | `[int]` |
| `SGP_GetBaseline` | — |
| `SGP_GetVersion` | — |
| `SGP_SoftReset` | — |
| `ShortName` | `[Name]` |
| `showChannelValues` | — |
| `showgpi` | — |
| `SHT_Calibrate` | `[DeltaTemp][DeltaHumidity]` |
| `SHT_ClearStatus` | — |
| `SHT_cycle` | `[int]` |
| `SHT_GetStatus` | — |
| `SHT_Heater` | `[1or0]` |
| `SHT_LaunchPer` | `[msb][lsb]` |
| `SHT_Measure` | — |
| `SHT_MeasurePer` | — |
| `SHT_ReadAlert` | — |
| `SHT_SetAlert` | `[temp_high, temp_low, hum_high, hum_low]` |
| `SHT_StopPer` | — |
| `simonirtest` | — |
| `SimSaveArgs` | — |
| `SM16703P_Init` | `[NumberOfLEDs][ColorOrder]` |
| `SM16703P_SetPixel` | `[index/all] [R] [G] [B]` |
| `SM16703P_SetRaw` | `[bUpdate] [byteOfs] [HexData]` |
| `SM16703P_Start` | — |
| `SM2135_Current` | `[CWCode][RGBCode]` |
| `SM2135_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `SM2135_RGBCW` | `[HexColor]` |
| `SM2235_Current` | `[Value]` |
| `SM2235_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `SM2235_RGBCW` | `[HexColor]` |
| `SoftI2C_SetClkPeriod` | `[period]` |
| `SPC` | `[Index][RGB]` |
| `SPITestFlash_Erase` | `CMD_SPITestFlash_Erase` |
| `SPITestFlash_ReadData` | `CMD_SPITestFlash_ReadData` |
| `SPITestFlash_ReadID` | `CMD_SPITestFlash_ReadID` |
| `SPITestFlash_Test` | `CMD_SPITestFlash_TestPages` |
| `SPITestFlash_WriteStr` | `CMD_SPITestFlash_WriteStr` |
| `SSID1` | `[ValueString]` |
| `stackOverflow` | — |
| `startDriver` | `[DriverName]` |
| `startScript` | `[FileName][Label][UniqueID]` |
| `StartTest` | `Test_Cmd_Start` |
| `StartupCommand` | `[Command in quotation marks][bRunAfter]` |
| `State` | — |
| `Status` | — |
| `stopAllScripts` | — |
| `stopBerry` | `[Berry code]` |
| `stopDriver` | `[DriverName]` |
| `stopScript` | `[UniqueID]` |
| `SwingH` | `CMD_SwingH` |
| `SwingV` | `CMD_SwingV` |

### T

| Perintah | Argumen |
|---|---|
| `TargetTemperature` | `CMD_TargetTemperature` |
| `TasTeleInterval` | `[SensorInterval][StateInterval]` |
| `testArgs` | — |
| `testAtoi` | — |
| `TestChannelSetToExpression` | `CMD_TestChannelSetToExpression` |
| `testFloats` | — |
| `TestIPtoStr` | `CMD_TestIPtoStr` |
| `testJSON` | — |
| `testLog` | — |
| `testMallocFree` | — |
| `TestMemcmp` | `CMD_TestMemcmp` |
| `TestMemcpy` | `CMD_TestMemcpy` |
| `TestMemset` | `CMD_TestMemset` |
| `TestParseIP` | `CMD_TestParseIP` |
| `testRealloc` | — |
| `TestSprintfForFloat` | `CMD_TestSprintfForFloat` |
| `TestSprintfForHex` | `CMD_TestSprintfForHex` |
| `TestSprintfForInteger` | `CMD_TestSprintfForInteger` |
| `TestStrcat` | `CMD_TestStrcat` |
| `TestStrcmp` | `CMD_TestStrcmp` |
| `TestStrcpy` | `CMD_TestStrcpy` |
| `testStrdup` | — |
| `TestStrlen` | `CMD_TestStrlen` |
| `TestStrncpy` | `CMD_TestStrncpy` |
| `testus` | `pin <pause in us> <testval 1 in us> [<testval n in us>...]` |
| `time_setDST` | ` Rule# [1/2] nthWeek month day hour DSToffset [additional minutes _after_ this Point: <DST-Offset> for 'start' of DST, 0 for 'end' of DST]` |
| `time_setLatLong` | `[Latlong]` |
| `time_setTime` | `[Value]` |
| `time_setTZ` | `[Value]` |
| `TimeSize` | — |
| `TM1650_Test` | `CMD_TM1650_Test` |
| `TMGN_Brightness` | `[Brigthness0to7][bOn]` |
| `TMGN_Char` | `[CharIndex] [CharCode]` |
| `TMGN_Clear` | — |
| `TMGN_Map` | `[Map0][Map1, etc]` |
| `TMGN_Print` | `[StartOfs] [MaxLenOr0] [StringText] [optionalBClampWithZeroesForClock]` |
| `TMGN_Read` | — |
| `TMGN_SetBit` | `[CharIndex] [BitIndex] [BitValue]` |
| `TMGN_SetupButtons` | `[Interval]` |
| `TMGN_Test` | — |
| `ToggleChannel` | `[ChannelIndex]` |
| `toggler_channel` | `[ChannelIndex]` |
| `toggler_enable` | `[1or0]` |
| `toggler_name` | — |
| `toggler_set` | `[Value]` |
| `TS_Clear` | — |
| `TS_Print` | `[StartOfs] [MaxLenOr0] [StringText] [optionalBClampWithZeroesForClock]` |
| `tuyaMcu_defWiFiState` | — |
| `tuyaMcu_enableAutoSend` | `[0/1]` |
| `tuyaMcu_sendCmd` | `[CommandIndex] [HexPayloadNBytes]` |
| `tuyaMcu_sendColor` | `[dpID] [red01] [green01] [blue01] [tuyaRGBformat]` |
| `tuyaMcu_sendCurTime` | — |
| `tuyaMcu_sendHeartbeat` | — |
| `tuyaMcu_sendMCUConf` | — |
| `tuyaMcu_sendProductInformation` | — |
| `tuyaMcu_sendQueryState` | — |
| `tuyaMcu_sendRSSI` | — |
| `tuyaMcu_sendState` | `[dpID][dpType][dpValue]` |
| `tuyaMcu_setBatteryAckDelay` | `[ackDelay]` |
| `tuyaMcu_setBaudRate` | `[BaudValue]` |
| `tuyaMcu_setDimmerRange` | `[Min][Max]` |
| `tuyaMcu_setupLED` | `[dpIDColor] [TasFormat] [dpIDPower]` |
| `tuyaMcu_testSendTime` | — |

### U

| Perintah | Argumen |
|---|---|
| `uartFakeHex` | `[HexString]` |
| `uartInit` | `[BaudRate]` |
| `uartSendASCII` | `[AsciiString]` |
| `uartSendHex` | `[HexString]` |
| `UCS1912_Test` | — |

### V

| Perintah | Argumen |
|---|---|
| `VCPPrecision` | `[VoltageDigits][CurrentDigitsAmpers][PowerDigitsWats][EnergyDigitsWh][Frequency]` |
| `VCPPublishIntervals` | `[MinDelayBetweenPublishes][ForcedPublishInterval]` |
| `VCPPublishThreshold` | `[VoltageDeltaVolts][CurrentDeltaAmpers][PowerDeltaWats][EnergyDeltaWh][Frequency]` |
| `VKL060_Off` | — |
| `VKL060_On` | — |
| `VKL060_SetConnected` | `[0\|1]` |
| `VKL060_SetUnit` | `[C\|F\|N]` |
| `VKL060_ShowBattery` | `[0..100]` |
| `VKL060_ShowErr` | — |
| `VKL060_ShowHumidity` | `[percent]` |
| `VKL060_ShowReset` | — |
| `VKL060_ShowTemp` | `[x10]` |
| `VKL060_Test` | — |
| `VoltageSet` | `Voltage` |

### W

| Perintah | Argumen |
|---|---|
| `waitFor` | `[EventName] [Argument]` |
| `WebServer` | `[0 - Stop / 1 - Start]` |
| `widget_clearAll` | — |
| `widget_create` | `[LocationIndex][bAllowCache][FileName]` |

### X

| Perintah | Argumen |
|---|---|
| `XiaomiCompact4_ResetFilter` | — |
| `XiaomiCompact4_SetBrightness` | `[FULL/MID/ZERO or 0-2]` |
| `XiaomiCompact4_SetChildLock` | `[0/1]` |
| `XiaomiCompact4_SetFavSpeed` | `[0-100]` |
| `XiaomiCompact4_SetFilterLifespan` | `[1-365]` |
| `XiaomiCompact4_SetMode` | `[FAV/NIGHT/AUTO or 0-2]` |
| `XiaomiCompact4_SetNightSpeed` | `[0-100]` |
| `XiaomiCompact4_SetPFactor` | `[0.01-10.00]` |
| `XiaomiCompact4_SetPower` | `[0/1]` |
