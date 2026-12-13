import { screen, userEvent, waitFor } from "@testing-library/react-native";
import SoundContainer from "components/ObsDetailsSharedComponents/Media/SoundContainer";
import React from "react";
import { renderComponent } from "tests/helpers/render";

const mockStartPlayer = jest.fn( ( ) => Promise.resolve( "started" ) );
const mockPausePlayer = jest.fn( ( ) => Promise.resolve( "paused" ) );
const mockStopPlayer = jest.fn( ( ) => Promise.resolve( "stopped" ) );

jest.mock( "react-native-audio-recorder-player", ( ) => ( {
  __esModule: true,
  // Imported by SoundRecorder, which the render helpers load
  AudioEncoderAndroidType: { AAC: 3 },
  AudioSourceAndroidType: { MIC: 1 },
  OutputFormatAndroidType: { MPEG_4: 2 },
  default: jest.fn( ).mockImplementation( ( ) => ( {
    addPlayBackListener: jest.fn( ),
    mmss: jest.fn( ( ) => "00:00" ),
    pausePlayer: mockPausePlayer,
    removePlayBackListener: jest.fn( ),
    seekToPlayer: jest.fn( ( ) => Promise.resolve( ) ),
    startPlayer: mockStartPlayer,
    stopPlayer: mockStopPlayer,
  } ) ),
} ) );

const sound = {
  file_url: "https://static.inaturalist.org/sounds/1.m4a",
  hidden: false,
};

const renderSoundContainer = ( isVisible = true, update = null ) => renderComponent(
  <SoundContainer isVisible={isVisible} sizeClass="h-72 w-screen" sound={sound} />,
  update,
);

describe( "SoundContainer", ( ) => {
  beforeEach( ( ) => {
    jest.clearAllMocks( );
  } );

  it( "pauses the player when the pause button is pressed", async ( ) => {
    const user = userEvent.setup( );
    renderSoundContainer( );
    await user.press( screen.getByLabelText( "Play" ) );
    await waitFor( ( ) => expect( mockStartPlayer ).toHaveBeenCalledWith( sound.file_url ) );
    await user.press( screen.getByLabelText( "Play" ) );
    await waitFor( ( ) => expect( mockPausePlayer ).toHaveBeenCalled( ) );
    expect( mockStopPlayer ).not.toHaveBeenCalled( );
  } );

  // On Android every player shares one native player that resumes when it's
  // paused, so a sound that's going away has to release it (MOB-2108)
  it( "stops the player when the sound goes out of view", async ( ) => {
    const user = userEvent.setup( );
    const { rerender } = renderSoundContainer( );
    await user.press( screen.getByLabelText( "Play" ) );
    await waitFor( ( ) => expect( mockStartPlayer ).toHaveBeenCalled( ) );
    renderSoundContainer( false, rerender );
    await waitFor( ( ) => expect( mockStopPlayer ).toHaveBeenCalled( ) );
    expect( mockPausePlayer ).not.toHaveBeenCalled( );
  } );

  it( "stops the player when it unmounts", async ( ) => {
    const user = userEvent.setup( );
    const { unmount } = renderSoundContainer( );
    await user.press( screen.getByLabelText( "Play" ) );
    await waitFor( ( ) => expect( mockStartPlayer ).toHaveBeenCalled( ) );
    unmount( );
    await waitFor( ( ) => expect( mockStopPlayer ).toHaveBeenCalled( ) );
    expect( mockPausePlayer ).not.toHaveBeenCalled( );
  } );
} );
